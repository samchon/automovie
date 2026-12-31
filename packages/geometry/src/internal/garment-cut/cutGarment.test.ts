import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanelOpening,
  IAutoMovieGarmentSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRigidTransform } from "../../math/algebra/AutoMovieGeometryRigidTransform";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryGarment } from "../../model/AutoMovieGeometryGarment";
import type { ICutInput } from "./ICutInput";
import { cutGarment } from "./cutGarment";
import { expandGarmentGroups } from "./expandGarmentGroups";
import { cutParameter } from "./cutParameter";

function rectangle(id: string): IAutoMovieGarmentDeclaration.IPiece {
  return {
    id, grain: { x: 0, y: 1 },
    runs: [
      { id: "base", from: { x: 0, y: 0 }, allowance: 0.1, opening: "hem" },
      { id: "right", from: { x: 2, y: 0 }, allowance: 0.1, opening: "right" },
      { id: "top", from: { x: 2, y: 1 }, allowance: 0.1, opening: "waist" },
      { id: "left", from: { x: 0, y: 1 }, allowance: 0.1, opening: "left" },
    ],
  };
}

const base: ICutInput["garment"] = {
  name: "panel", density: 3, pieces: [rectangle("front")], seams: [],
};

test("indexed charts preserve named ports, loop edits, nested numeric indices and independent panels", () => {
  const count = { name: "wrap.courses", value: 3, least: 1, most: 8, reason: "Whole courses." };
  const group: IAutoMovieGarmentDeclaration.IGroup = {
    count, index: "i", first: 1,
    each: {
      pieces: [rectangle("band{i}")],
      ports: { "start.{i}": {
        spans: [{ panel: "band{i}", edge: "right", from: 0, to: 1 }],
        runs: [{ piece: "band{i}", run: "right" }],
      } },
      groups: [{
        count: { ...count, name: "sides", value: 2 }, index: "j",
        each: {
          points: { "band{i}": [{
            type: "point", id: "p{j.flat}", x: { at: 0, plus: { spacing: "{j.flat}" } },
            y: { at: 0, plus: { spacing: "-{i}" } },
          }] },
        },
      }],
    },
    atSecond: { openings: { "band{i}": { base: null } } },
    beforeLast: { openings: { "band{i}": { top: "band{i.next}" } } },
    atLast: { openings: { "band{i}": { top: "band{i.first}" } } },
  };
  const result = expandGarmentGroups({ pieces: base.pieces, groups: [group] });
  assert.ok(result.success);
  assert.deepEqual(result.value.ports!["start.2"], {
    spans: [{ panel: "band2", edge: "right", from: 0, to: 1 }],
    runs: [{ piece: "band2", run: "right" }],
  });
  const pieces = result.value.pieces!;
  assert.equal(pieces[0], base.pieces[0]);
  assert.deepEqual(pieces.slice(1).map((piece) => piece.runs[2]!.opening), ["band2", "band3", "band1"]);
  assert.ok(!("opening" in pieces[2]!.runs[0]!));
  assert.deepEqual(pieces[2]!.points![1], {
    type: "point", id: "p3", x: { at: 0, plus: { spacing: 3 } }, y: { at: 0, plus: { spacing: -2 } },
  });
  const failed = { ...count, value: 3.5 };
  const rejected = { ...group, count: failed };
  const bare = expandGarmentGroups({ pieces: base.pieces, groups: [rejected, rejected] });
  assert.ok(!bare.success);
  assert.deepEqual(bare.errors.map((error) => error.segments), [["wrap", "courses"]]);
  assert.deepEqual(bare.value.pieces, base.pieces);
  const cut = cutGarment({ sections: {}, garment: {
    ...base, groups: [rejected, rejected],
    limits: [{ path: count.name, value: failed.value, reason: count.reason,
      whole: true, minimum: count.least, maximum: count.most }],
  } });
  assert.ok(!cut.success && cut.value);
  assert.deepEqual(cut.errors.map(({ segments, value }) => [segments, value]), [[["wrap", "courses"], 3.5]]);
  assert.equal(cut.value.pattern.panels.length, 1);
});

test("a chart cut after expansion matches a separately authored loop", () => {
  const panel = rectangle("front");
  const grouped = cutGarment({ garment: {
    ...base, pieces: [{ ...panel, runs: [] }], groups: [{
      index: "edge", count: { name: "edges", value: 4, least: 3, reason: "Closed polygon." },
      cycle: panel.runs.map((run) => ({ runs: { front: [run] } })),
    }],
  }, sections: {} });
  const explicit = cutGarment({ garment: base, sections: {} });
  assert.ok(explicit.success);
  assert.deepEqual(grouped, explicit);
});

test("a diamond edge fits its declared length on both sides of the solved axis", () => {
  for (const width of [0.009, 0.024, 0.052]) {
    const result = cutGarment({ sections: {}, garment: {
      ...base,
      unknowns: [{ id: "rise", from: 0.0275, below: 0.055 }],
      solve: [{
        unknowns: ["rise"],
        lengths: [{ runs: [{ piece: "diamond", run: "out" }], equals: 0.055 }],
      }],
      pieces: [{
        id: "diamond", grain: { x: 0, y: 1 },
        runs: [
          { id: "out", from: { x: 0, y: 0 }, allowance: 0, opening: "rim",
            through: [{ x: width / 2, y: { at: 0, plus: { rise: 0.5 } } }] },
          { id: "in", from: { x: 0, y: { at: 0, plus: { rise: 1 } } }, allowance: 0, opening: "rim",
            through: [{ x: -width / 2, y: { at: 0, plus: { rise: 0.5 } } }] },
        ],
      }],
    } });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const rise = result.value.solution.rise!;
    assert.ok(rise > 0 && rise < 0.055);
    assert.ok(Math.abs(Math.hypot(rise, width) - 0.055) < 1e-8);
    const edges = result.value.pattern.panels[0]!.edges;
    assert.equal(edges.length, 2);
    assert.ok(Math.abs(edges[0]!.points[1]!.x - edges[1]!.points[1]!.x - width) < 1e-12);
    for (const { points } of edges) {
      assert.equal(points.length, 3);
      const [a, m, b] = points;
      const walked = Math.hypot(m!.x - a!.x, m!.y - a!.y) + Math.hypot(b!.x - m!.x, b!.y - m!.y);
      assert.ok(Math.abs(walked - 0.055) < 1e-8);
    }
  }
});

test("a failed ratio preserves independent measure findings and leaves valid panels available", () => {
  const result = cutGarment({ sections: {}, garment: {
    ...base,
    figures: [
      { id: "drop", value: 0 },
      { id: "intake", value: { type: "quotient", numerator: 0.08, denominator: "drop" } },
    ],
    limits: [
      { path: "height", value: 0, above: 0, reason: "positive height" },
      { path: "span", value: -0.2, above: 0, reason: "positive span", severity: "warning" },
    ],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments, value }) => [segments, value]), [
    [["figures", 1, "value", "denominator"], 0], [["height"], 0],
  ]);
  assert.deepEqual(result.warnings?.map(({ segments }) => segments), [["span"]]);
  assert.equal(result.value!.outlines[0]!.grossArea, 2);
});

test("a whole count checks the original value independently of the interval", () => {
  const result = cutGarment({ sections: {}, garment: {
    ...base,
    figures: [{ id: "count", value: 3.5 }],
    limits: [
      { path: "copies", value: { at: 0, plus: { count: 1 } }, whole: true, minimum: 3, reason: "whole copies" },
      { path: "extent", value: 3.5, minimum: 3, reason: "continuous length" },
      { path: "minimum", value: 3, whole: true, minimum: 3, reason: "three or more" },
      { path: "small", value: 2, whole: true, minimum: 3, reason: "three or more" },
    ],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
    ["range", ["copies"], 3.5], ["range", ["small"], 2],
  ]);
  assert.equal(result.value!.solution.count, 3.5);
  assert.equal(result.value!.outlines[0]!.grossArea, 2);
});

test("cut offsets, mirrored dart mass, material seam and open rim agree", (): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, pieces: [{ ...rectangle("front"), mirror: true,
      darts: [{ run: "top", at: 0.5, intake: 0.5, depth: 0.5 }],
      placement: { translation: { x: 1, y: 2, z: 3 }, pivot: { x: 2, y: 1 } },
    }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const { outlines, pattern, placements, topology } = result.value;
  assert.equal(outlines[0]!.grossArea, 2);
  assert.ok(Math.abs(outlines[0]!.cutArea - 2.2 * 1.2) < 1e-12);
  assert.equal(placements.front!.pivot.x, -2);
  assert.deepEqual(pattern.panels[0]!.darts, [
    { edge: "top", from: 0.625, to: 0.875, apex: { x: -1.5, y: 0.5 } },
  ]);
  assert.ok(topology);
  assert.equal(topology.rims.length, 1);
  assert.equal(topology.rims[0]!.particles.length, 5);
  assert.equal(topology.seams.length, 1);
  const { a, b } = topology.seams[0]!;
  assert.notEqual(a[0], b[0]);
  assert.equal(topology.particles[a[0]!], topology.particles[b[0]!]);
  assert.equal(topology.masses.reduce((x: number, y: number): number => x + y, 0), 3 * (2 - 0.125));
});

test("a piece of three cloths weighs three times as much, and a hem has its plies as far as its allowance turns in", (): void => {
  const cut = (change: Partial<ICutInput["garment"]>) => {
    const result = cutGarment({ sections: {}, garment: { ...base, spacing: 0.05, ...change } });
    assert.ok(result.success, JSON.stringify(result));
    return result.value.topology!;
  };
  const weigh = ({ masses }: { masses: readonly number[] }): number => masses.reduce((sum, mass) => sum + mass, 0);
  assert.equal(cut({}).plies, undefined);
  const thick = cut({ pieces: [{ ...rectangle("front"), plies: 3 }] });
  assert.ok(thick.plies!.every((count) => count === 3));
  assert.ok(Math.abs(weigh(thick) - 3 * weigh(cut({}))) < 1e-9);
  for (const [plies, reach] of [[2, 0.1], [3, 0.05]] as const) {
    const hemmed = cut({ finishes: [{ opening: "hem", plies }] });
    for (const [i, { y }] of hemmed.flat.entries()) assert.equal(hemmed.plies![i], y <= reach + 1e-9 ? plies : 1, `${y}`);
    // The next row of vertices has one cloth, so the turned part ends within one spacing.
    const turned: number = (weigh(hemmed) - weigh(cut({}))) / 3 / 2 / (plies - 1);
    assert.ok(turned > reach - 0.05 / 2 && turned < reach + 0.05, `${turned}`);
  }
  const told = cutGarment({ sections: {}, garment: { ...base, spacing: 0.05, pieces: [{ ...rectangle("front"), plies: 0.5 }] } });
  assert.ok(!told.success);
  assert.deepEqual(told.errors.map(({ segments }) => segments), [["pieces", 0, "plies"]]);
  assert.equal(weigh(told.value!.topology!), weigh(cut({})));
});

test("a closure is published at the draw vertices of its two sites", (): void => {
  const closures = [
    { id: "low", left: { panel: "a", point: { x: 0, y: 0 } }, right: { panel: "b", point: { x: 2, y: 0 } } },
    { id: "high", left: { panel: "a", point: { x: 0, y: 1 } }, right: { panel: "b", point: { x: 2, y: 1 } } },
  ];
  const result = cutGarment({ sections: {}, garment: { ...base, pieces: [rectangle("a"), rectangle("b")], closures } });
  assert.ok(result.success, JSON.stringify(result));
  const { flat, panels, closures: shut } = result.value.topology!;
  assert.deepEqual(shut!.map(({ id, left, right }) => ({
    id, left: { panel: panels[left], point: flat[left] }, right: { panel: panels[right], point: flat[right] },
  })), closures);
});

test("a button inside a piece stands on a vertex of the cloth, and one beside it is left out", (): void => {
  const cut = (x: number, spacing?: number) => cutGarment({ sections: {}, garment: {
    ...base, ...(spacing && { spacing }), pieces: [rectangle("a"), rectangle("b")],
    closures: [{ id: "button", left: { panel: "a", point: { x, y: 0.5 } }, right: { panel: "b", point: { x: 2, y: 1 } } }],
  } });
  for (const spacing of [undefined, 0.3]) {
    const result = cut(0.4, spacing);
    assert.ok(result.success, JSON.stringify(result));
    const { flat, panels, closures, indices } = result.value.topology!;
    const { left } = closures![0]!;
    assert.deepEqual([panels[left], flat[left]], ["a", { x: 0.4, y: 0.5 }]);
    assert.ok(indices.includes(left));
  }
  const beside = cut(3);
  assert.ok(!beside.success);
  assert.deepEqual(beside.errors.map(({ segments }) => segments), [["closures", 0]]);
  assert.deepEqual(beside.value!.closures, []);
  assert.equal(beside.value!.topology!.closures, undefined);
});

test("a run bent by its middle passes through it and leaves square to its chord", (): void => {
  const piece = rectangle("front");
  const [coarse, fine] = [64, 128].map((segments): number => {
    const result = cutGarment({ sections: {}, garment: { ...base, pieces: [{ ...piece, runs: piece.runs.map((run) =>
      run.id === "right" ? { ...run, segments, bend: { middle: { x: 2.5, y: 0.5 } } } : run) }] } });
    assert.ok(result.success, JSON.stringify(result));
    const { points } = result.value.pattern.panels[0]!.edges.find(({ id }) => id === "right")!;
    assert.deepEqual(points[segments / 2], { x: 2.5, y: 0.5 });
    assert.equal(Math.max(...points.map(({ x }) => x)), 2.5);
    return points[1]!.y / (points[1]!.x - 2);
  }) as [number, number];
  // The slope of the first chord is that of the curve's start and a part that
  // halves with the chord. Only the start is left, to the square of a chord's share.
  assert.ok(Math.abs(2 * fine - coarse) <= 1 / 64 ** 2, `${coarse} ${fine}`);
});

test("a run through several places has no corner at them, and goes nowhere beyond the two that it is between", (): void => {
  const piece = rectangle("front");
  const through = [{ x: 2.4, y: 0.3 }, { x: 2.1, y: 0.6 }, { x: 2.1, y: 0.8 }];
  const draw = (segments?: number): { points: readonly IAutoMovieVector2[]; sampled?: boolean } => {
    const result = cutGarment({ sections: {}, garment: { ...base, pieces: [{ ...piece, runs: piece.runs.map((run) =>
      run.id === "right" ? { ...run, through, ...(segments && { segments }) } : run) }] } });
    assert.ok(result.success, JSON.stringify(result));
    return result.value.pattern.panels[0]!.edges.find(({ id }) => id === "right")!;
  };
  const ends = [{ x: 2, y: 0 }, ...through, { x: 2, y: 1 }];
  assert.deepEqual(draw().points, ends);
  const steps: number = 128;
  const { points } = draw(steps);
  assert.equal(points.length, (ends.length - 1) * steps + 1);
  for (const [i, end] of ends.entries()) assert.deepEqual(points[i * steps], end);
  for (const [i, { x, y }] of points.entries()) {
    const at: number = Math.min(ends.length - 2, Math.floor(i / steps));
    const [a, b] = [ends[at]!, ends[at + 1]!];
    assert.ok(x >= Math.min(a.x, b.x) - 1e-12 && x <= Math.max(a.x, b.x) + 1e-12, `${i} ${x}`);
    assert.ok(y >= a.y - 1e-12 && y <= b.y + 1e-12, `${i} ${y}`);
  }
  // A corner keeps its angle however short the chords are. What is smooth turns by less than a tenth in them.
  for (let i: number = 1; i < points.length - 1; ++i) {
    const [a, b, c] = [points[i - 1]!, points[i]!, points[i + 1]!];
    const [p, q] = [{ x: b.x - a.x, y: b.y - a.y }, { x: c.x - b.x, y: c.y - b.y }];
    const turn: number = Math.abs(p.x * q.y - p.y * q.x) / (Math.sqrt(p.x * p.x + p.y * p.y) * Math.sqrt(q.x * q.x + q.y * q.y));
    assert.ok(turn < 0.1, `${i} ${turn}`);
  }
});

test("match a copied notch across opposite edges and subdivide shared particles", (): void => {
  const pieces: IAutoMovieGarmentDeclaration.IPiece[] = ["a", "b"].map(
    (id: string): IAutoMovieGarmentDeclaration.IPiece => {
      const p: IAutoMovieGarmentDeclaration.IPiece = rectangle(id);
      return { ...p, runs: p.runs.map((run: IAutoMovieGarmentDeclaration.IRun): IAutoMovieGarmentDeclaration.IRun => {
        if (run.id !== (id === "a" ? "right" : "left")) return run;
        return { id: run.id, from: run.from, allowance: 0.1,
          ...(id === "a" ? { notches: [{ id: "match", at: 0.25 }] } : {}) };
      }) };
    },
  );
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, pieces, spacing: 0.5, seams: [{
      id: "join", mark: true,
      a: [{ panel: "a", edge: "right", from: 0, to: 1 }],
      b: [{ panel: "b", edge: "left", from: 1, to: 0 }],
    }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const { topology, pattern } = result.value;
  assert.ok(topology);
  const edge: IAutoMovieGarmentEdge = pattern.panels[1]!.edges[3]!;
  assert.deepEqual(edge.notches, [{ id: "match", at: 0.75 }]);
  const seam = topology.seams[0]!;
  assert.deepEqual(seam.notches, [null, "match", null, null]);
  for (const [i, a] of seam.a.entries())
    assert.equal(topology.particles[a], topology.particles[seam.b[i]!]);
  assert.equal(topology.rims.length, 1);
  // The seam is pressed open, so the allowance of 0.1 lies on the first vertices beside it alone.
  const { plies, flat } = topology;
  const seamed: Set<number> = new Set([...seam.a, ...seam.b]);
  for (const [i, count] of plies!.entries()) assert.equal(count, seamed.has(i) ? 2 : 1);
  // Two pieces of 2 square metres, and on each the allowance as the faces beside the seam share it.
  let area: number = 0;
  for (let i: number = 0; i < topology.indices.length; i += 3) {
    const [a, b, c] = topology.indices.slice(i, i + 3) as [number, number, number];
    area += ((flat[b]!.x - flat[a]!.x) * (flat[c]!.y - flat[a]!.y) - (flat[b]!.y - flat[a]!.y) * (flat[c]!.x - flat[a]!.x)) / 2 *
      (1 + [a, b, c].filter((v) => seamed.has(v)).length / 3);
  }
  assert.ok(area > 4);
  assert.ok(Math.abs(topology.masses.reduce((x: number, y: number): number => x + y, 0) - 3 * area) < 1e-12);
});

test("measured section and height drive a coupled length fitting", (): void => {
  const x: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { width: 1 } };
  const y: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { length: 1 } };
  const result: ReturnType<typeof cutGarment> = cutGarment({
    sections: { waist: { center: { x: 3, y: 1, z: 4 }, frontLeft: 0.25, frontRight: 0.25, backLeft: 0.25, backRight: 0.25 } },
    garment: { ...base, density: null, figures: [
      { id: "arc", value: { type: "section", section: "waist", arc: "frontLeft" } },
      { id: "level", value: { type: "section-height", section: "waist" } },
    ], unknowns: [{ id: "width", below: 2 }, { id: "length", below: 2 }],
    solve: [{ unknowns: ["width", "length"], lengths: [
      { runs: [{ piece: "p", run: "base" }], equals: "arc" },
      { runs: [{ piece: "p", run: "right" }], equals: "level" },
    ] }],
    pieces: [{ id: "p", grain: { x: 1, y: 0 }, runs: [
      { id: "base", from: { x: 0, y: 0 }, allowance: 0, opening: "rim" },
      { id: "right", from: { x, y: 0 }, allowance: 0, opening: "rim" },
      { id: "top", from: { x, y }, allowance: 0, opening: "rim" },
      { id: "left", from: { x: 0, y }, allowance: 0, opening: "rim" },
    ] }] },
  });
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.value.solution.width, 0.25);
  assert.equal(result.value.solution.length, 1);
  assert.equal(result.value.topology, null);
});

test("a fitting that its condition leaves out keeps the starting value of its unknown", (): void => {
  const widths = [1, -1].map((wide) => {
    const x: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { width: 1 } };
    const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
      ...base, density: null, figures: [{ id: "wide", value: wide }], unknowns: [{ id: "width", from: 0.75, below: 2 }],
      solve: [{ when: { figure: "wide", positive: true }, unknowns: ["width"], lengths: [{ runs: [{ piece: "p", run: "base" }], equals: 0.25 }] }],
      pieces: [{ id: "p", grain: { x: 1, y: 0 }, runs: [
        { id: "base", from: { x: 0, y: 0 }, allowance: 0, opening: "rim" },
        { id: "right", from: { x, y: 0 }, allowance: 0, opening: "rim" },
        { id: "top", from: { x, y: 1 }, allowance: 0, opening: "rim" },
        { id: "left", from: { x: 0, y: 1 }, allowance: 0, opening: "rim" },
      ] }],
    } });
    assert.ok(result.success, JSON.stringify(result));
    return result.value.solution.width;
  });
  assert.deepEqual(widths, [0.25, 0.75]);
});

test("a minimum cannot hide overflow, a pole or an unavailable section", (): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, figures: [
      { id: "a", value: { type: "least", values: [{ type: "product", values: [Number.MAX_VALUE, 2] }, 1] } },
      { id: "b", value: { type: "leastBy", values: [{ value: 1, by: 1 }, { value: 2, by: { type: "tan", degrees: 90 } }] } },
      { id: "c", value: { type: "section-height", section: "missing" } },
      { id: "d", value: "c" },
    ],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.segments), [
    ["figures", 0, "value", "values", 0],
    ["figures", 1, "value", "values", 1, "by"],
    ["figures", 2, "value", "section"],
  ]);
});

test("a hold's level follows the figures of the cut", (): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, figures: [{ id: "drop", value: 0.5 }],
    holds: [{ opening: "waist", level: { at: 0.125, plus: { drop: -1 } } }, { opening: "hem" }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(result.value.holds.map(({ level }) => level), [-0.375, undefined]);
});

test("report independent authored limits in declaration order before drafting invalid pieces", () => {
  const result = cutGarment({ sections: {}, garment: {
    ...base, pieces: [], figures: [{ id: "length", value: -1 }],
    limits: [
      { path: "darts[0].depth", value: -0.1, above: 0, reason: "positive depth" },
      { path: "body.length", value: { at: 0, plus: { length: 1 } }, above: 0, reason: "positive length" },
    ],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments, value }) => [segments, value]), [
    [["darts", 0, "depth"], -0.1], [["body", "length"], -1],
  ]);
});

test("sites follow a mirrored piece with their cloth to the left", (): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, figures: [{ id: "pockets", value: 0 }],
    pieces: [{ ...rectangle("front"), mirror: true, points: [{ type: "point", id: "mouth", x: 0.2, y: 0.5 }] }],
    sites: [
      { type: "ledge", id: "waistEdge", at: { type: "run", piece: "front", run: "top", from: 0.25, to: 0.5 } },
      { type: "socket", id: "pocket", depth: 0.2, side: "inner",
        at: { type: "line", piece: "front", points: ["mouth", { x: 0.6, y: 0.5 }] } },
      { type: "socket", id: "bottom", depth: 0.3, at: { type: "opening", opening: "hem" } },
      { type: "socket", id: "back", when: { figure: "pockets", positive: true }, depth: 0.2,
        at: { type: "opening", opening: "none" } },
      { type: "ledge", id: "button", at: { type: "mark", piece: "front", point: "mouth", toward: { x: 0.6, y: 0.5 } } },
    ],
  } });
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(result.value.sites, [
    { id: "waistEdge", type: "ledge", side: "outer", depth: null,
      place: { type: "line", panel: "front", points: [{ x: -1, y: 1 }, { x: -1.5, y: 1 }] } },
    { id: "pocket", type: "socket", side: "inner", depth: 0.2,
      place: { type: "line", panel: "front", points: [{ x: -0.6, y: 0.5 }, { x: -0.2, y: 0.5 }] } },
    { id: "bottom", type: "socket", side: "outer", depth: 0.3, place: { type: "opening", opening: "hem" } },
    { id: "button", type: "ledge", side: "outer", depth: null,
      place: { type: "mark", panel: "front", point: { x: -0.2, y: 0.5 }, along: { x: 1, y: 0 } } },
  ]);
});

test("a solid lies at its site with its own offset and turn, and follows the bent cloth", (): void => {
  const disc = { type: "cylinder", radius: 0.01, height: 0.004 } as const;
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, figures: [
      { id: "open", value: 0 },
      { id: "offset", value: { type: "product", values: [disc.height, 0.5] } },
    ],
    sites: [
      { type: "ledge", id: "edge", at: { type: "run", piece: "front", run: "right" } },
      { type: "ledge", id: "none", when: { figure: "open", positive: true }, at: { type: "run", piece: "front", run: "left" } },
    ],
    solids: [
      { id: "button", site: "edge", shape: disc, turn: { x: 90 }, offset: { y: -0.05, z: "offset" }, mass: 0.001 },
      { id: "ball", site: "edge", shape: { type: "sphere", radius: 0.01 }, mass: 0.002 },
      { id: "hidden", site: "edge", when: { figure: "open", positive: true }, shape: disc, mass: 0.001 },
      { id: "homeless", site: "none", shape: disc, mass: 0.001 },
    ],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const [button, ball, ...others] = result.value.solids!;
  assert.deepEqual(others, []);
  assert.deepEqual([button!.id, button!.site, button!.mass, button!.forms.length], ["button", "edge", 0.001, 1]);
  // The disc is 20 mm wide and 4 mm thick, so its line lies across it, 2 mm inside its rim.
  assert.ok(Math.abs(button!.radius - 0.002) < 1e-9);
  assert.ok(button!.line.every((end) => Math.abs(end.y + 0.05) < 1e-3 && Math.abs(end.z - 0.002) < 1e-9 || Math.abs(end.x) < 1e-3));
  assert.ok(Math.abs(AutoMovieGeometryVector3.distance(button!.line[0], button!.line[1]) - 0.016) < 1e-3);
  // A ball has no long side. Its line stays inside it and still has a length.
  assert.ok(Math.abs(ball!.radius - 0.005) < 1e-3 && AutoMovieGeometryVector3.distance(ball!.line[0], ball!.line[1]) > 0.009);

  const { flat } = result.value.topology!;
  const turn = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0.42, z: 0.56 });
  const place = AutoMovieGeometryRigidTransform.preparePoint({ position: { x: 1, y: 2, z: 3 }, rotation: turn });
  const positions: number[] = flat.flatMap(({ x, y }) => {
    const at: IAutoMovieVector3 = place({ x, y, z: 0 });
    return [at.x, at.y, at.z];
  });
  const { parts, materials } = AutoMovieGeometryGarment.placeSolids("coat", result.value, positions);
  assert.deepEqual([parts.map(({ id }) => id), materials], [["layer.coat/button", "layer.coat/ball"], []]);
  // The edge ends the cloth at x = 2, so 5 cm into the cloth and 2 mm out of it.
  assert.ok(AutoMovieGeometryVector3.distance(parts[0]!.transform!.translation, place({ x: 1.95, y: 0.5, z: 0.002 })) < 1e-9);
  const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(parts[0]!.transform!.rotation, { x: 0, y: 1, z: 0 });
  assert.ok(AutoMovieGeometryVector3.distance(axis, AutoMovieGeometryQuaternion.rotateVector(turn, { x: 0, y: 0, z: 1 })) < 1e-9);
});

test("a solid that cannot be had is told and left out, and the rest is cut", (): void => {
  const ball = { type: "sphere", radius: 0.01 } as const;
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base,
    sites: [{ type: "ledge", id: "edge", at: { type: "run", piece: "front", run: "right" } }],
    solids: [
      { id: "lost", site: "nowhere", shape: ball, mass: 0.001 },
      { id: "flat", site: "edge", shape: { type: "sphere", radius: 0 }, mass: 0.001 },
      { id: "light", site: "edge", shape: ball, mass: 0 },
      { id: "light", site: "edge", shape: ball, mass: 0.001 },
    ],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [
    ["reference", ["solids", 0, "site"]],
    ["range", ["solids", 1, "shape", "radius"]],
    ["range", ["solids", 1]],
    ["range", ["solids", 2, "mass"]],
    ["reference", ["solids", 3, "id"]],
  ]);
  assert.deepEqual(result.value!.solids!.map(({ id, mass }) => [id, mass]), [["light", 0]]);
});

test("a solid derives its mass from bulk density and built shape volume, and reports missing or dual weight inputs", (): void => {
  const cube = { type: "box", width: 0.02, height: 0.01, depth: 0.05 } as const;
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base,
    sites: [{ type: "ledge", id: "edge", at: { type: "run", piece: "front", run: "right" } }],
    solids: [
      { id: "brass", site: "edge", shape: cube, density: 8500 },
      { id: "neither", site: "edge", shape: cube },
      { id: "both", site: "edge", shape: cube, mass: 0.05, density: 8500 },
      { id: "bothInvalidDensity", site: "edge", shape: cube, mass: 0.05, density: 0 },
      { id: "zeroDensity", site: "edge", shape: cube, density: 0 },
    ],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [
    ["range", ["solids", 1, "mass"]],
    ["range", ["solids", 2, "density"]],
    ["range", ["solids", 3, "density"]],
    ["range", ["solids", 4, "density"]],
  ]);
  const bothInvalidFinding = result.errors.find(
    ({ segments }) => segments[0] === "solids" && segments[1] === 3,
  );
  assert.match(bothInvalidFinding!.reason, /not both/);
  const byId = new Map(result.value!.solids!.map((solid) => [solid.id, solid.mass]));
  assert.ok(Math.abs(byId.get("brass")! - 0.02 * 0.01 * 0.05 * 8500) < 1e-12);
  assert.equal(byId.get("neither"), 0);
  assert.equal(byId.get("both"), 0.05);
  assert.equal(byId.get("bothInvalidDensity"), 0.05);
  assert.equal(byId.get("zeroDensity"), 0);
});

test("a site with stops moves with its solid to the last shut closure, and unknown stop closures are left out", (): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base,
    pieces: [rectangle("a"), rectangle("b")],
    closures: [
      { id: "low", left: { panel: "a", point: { x: 0, y: 0.4 } }, right: { panel: "b", point: { x: 2, y: 0.4 } } },
      { id: "high", left: { panel: "a", point: { x: 0, y: 0.8 } }, right: { panel: "b", point: { x: 2, y: 0.8 } } },
    ],
    sites: [{
      type: "ledge",
      id: "pull",
      at: { type: "line", piece: "a", points: [{ x: 0, y: 0.2 }, { x: 0, y: 0.1 }] },
      stops: [
        { closure: "low", at: { type: "line", piece: "a", points: [{ x: 0, y: 0.45 }, { x: 0, y: 0.35 }] } },
        { closure: "high", at: { type: "mark", piece: "a", point: { x: 0, y: 0.8 }, toward: { x: 0, y: 0 } } },
      ],
    }],
    solids: [{ id: "pull", site: "pull", shape: { type: "sphere", radius: 0.01 }, mass: 0.004 }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const { flat } = result.value.topology!;
  const positions: number[] = flat.flatMap(({ x, y }) => [x, y, 0]);
  const yAt = (fastened?: readonly string[]): number =>
    AutoMovieGeometryGarment.placeSolids("coat", result.value, positions, fastened).parts[0]!.transform!.translation.y;
  assert.ok(Math.abs(yAt() - 0.15) < 1e-9);
  assert.ok(Math.abs(yAt([]) - 0.15) < 1e-9);
  assert.ok(Math.abs(yAt(["low"]) - 0.4) < 1e-9);
  assert.ok(Math.abs(yAt(["low", "high"]) - 0.8) < 1e-9);
  const bad = cutGarment({ sections: {}, garment: {
    ...base,
    sites: [{
      type: "ledge",
      id: "pull",
      at: { type: "run", piece: "front", run: "right" },
      stops: [{ closure: "missing", at: { type: "run", piece: "front", run: "right" } }],
    }],
  } });
  assert.ok(!bad.success);
  assert.deepEqual(bad.errors.map(({ kind, segments }) => [kind, segments]), [["reference", ["sites", 0, "stops", 0, "closure"]]]);
  assert.equal(bad.value!.sites[0]!.stops, undefined);
});

test("each site keeps to its place and axes on cloth that is turned, moved and bent", (): void => {
  const line = (points: IAutoMovieVector2[]) => ({ type: "line", piece: "front", points }) as const;
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, pieces: [rectangle("front")], spacing: 0.3,
    folds: [{ id: "roll", piece: "front", points: [{ x: 0, y: 0.5 }, { x: 2, y: 0.5 }], degrees: 90 }],
    sites: [
      { type: "ledge", id: "waist", at: { type: "run", piece: "front", run: "top", from: 0.25, to: 0.5 } },
      { type: "ledge", id: "under", side: "inner", at: { type: "run", piece: "front", run: "base" } },
      { type: "surface", id: "palm", at: line([{ x: 0.2, y: 0.6 }, { x: 0.6, y: 0.6 }, { x: 0.6, y: 0.8 }, { x: 0.2, y: 0.8 }]) },
      // Both lie on the fold, one on each leaf.
      { type: "socket", id: "upper", depth: 0.1, at: line([{ x: 0.4, y: 0.5 }, { x: 0.8, y: 0.5 }]) },
      { type: "socket", id: "lower", depth: 0.1, at: line([{ x: 0.8, y: 0.5 }, { x: 0.4, y: 0.5 }]) },
      { type: "socket", id: "bottom", depth: 0.1, at: { type: "opening", opening: "hem" } },
    ],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const { flat, particles, sites } = result.value.topology!;
  const turn = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0.42, z: 0.56 });
  const place = AutoMovieGeometryRigidTransform.preparePoint({ position: { x: 1, y: 2, z: 3 }, rotation: turn });
  /** The sheet, with its upper half bent straight up out of the outer side. */
  const bent = ({ x, y }: IAutoMovieVector2): IAutoMovieVector3 =>
    y > 0.5 ? { x, y: 0.5, z: y - 0.5 } : { x, y, z: 0 };
  const cloth: IAutoMovieVector3[] = [];
  for (const [i, point] of flat.entries()) cloth[particles[i]!] = place(bent(point));
  const expected: Record<string, readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3]> = {
    // Position, then the axes +Y and +Z, before the sheet is placed.
    waist: [{ x: 1.25, y: 0.5, z: 0.5 }, { x: 0, y: 0, z: 1 }, { x: 0, y: -1, z: 0 }],
    under: [{ x: 1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: -1 }],
    palm: [{ x: 0.4, y: 0.5, z: 0.2 }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: -1 }],
    upper: [{ x: 0.6, y: 0.5, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: -1, z: 0 }],
    lower: [{ x: 0.6, y: 0.5, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }],
  };
  assert.deepEqual(sites!.map(({ id }) => id), [...Object.keys(expected), "bottom"]);
  for (const site of sites!) {
    const frame = AutoMovieGeometryGarment.readSite(site, (particle) => cloth[particle]!);
    // A straight hem alone encloses nothing, so it is no mouth until the cloth is closed.
    if (site.id === "bottom") {
      assert.equal(site.type === "mouth" && site.particles.length > 2, true);
      continue;
    }
    const [position, y, z] = expected[site.id]!;
    assert.ok(AutoMovieGeometryVector3.distance(frame!.position, place(position)) < 1e-9, site.id);
    const rotate = (axis: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(turn, axis);
    assert.ok(AutoMovieGeometryVector3.distance(AutoMovieGeometryQuaternion.rotateVector(frame!.rotation, { x: 0, y: 1, z: 0 }), rotate(y)) < 1e-9, site.id);
    assert.ok(AutoMovieGeometryVector3.distance(AutoMovieGeometryQuaternion.rotateVector(frame!.rotation, { x: 0, y: 0, z: 1 }), rotate(z)) < 1e-9, site.id);
  }
});

test("the end of a sleeve points out of the arm hole, toward the start of its first run", (): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, spacing: 0.1,
    pieces: [{ ...rectangle("front"), runs: rectangle("front").runs.map((run) =>
      run.id === "left" || run.id === "right" ? { id: run.id, from: run.from, allowance: 0.1 } : run) }],
    seams: [{ id: "arm", a: [{ panel: "front", edge: "right", from: 0, to: 1 }], b: [{ panel: "front", edge: "left", from: 1, to: 0 }] }],
    sites: [
      { type: "socket", id: "hand", depth: 0.5, at: { type: "opening", opening: "hem" } },
      { type: "socket", id: "shoulder", depth: 0.5, at: { type: "opening", opening: "waist" } },
    ],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const { flat, particles, sites } = result.value.topology!;
  const radius: number = 2 / (2 * Math.PI);
  const cloth: IAutoMovieVector3[] = [];
  // Seen from outside a tube about +Y, the chart's +X runs from +Z toward +X.
  for (const [i, { x, y }] of flat.entries())
    cloth[particles[i]!] = { x: radius * Math.sin(x / radius), y, z: radius * Math.cos(x / radius) };
  const [hand, shoulder] = sites!.map((site) => AutoMovieGeometryGarment.readSite(site, (particle) => cloth[particle]!)!);
  const axis = (frame: IAutoMovieRigidTransform, x: number, y: number) =>
    AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x, y, z: 0 });
  assert.ok(AutoMovieGeometryVector3.distance(hand!.position, { x: 0, y: 0, z: 0 }) < 1e-9);
  assert.ok(AutoMovieGeometryVector3.distance(axis(hand!, 0, 1), { x: 0, y: -1, z: 0 }) < 1e-9);
  assert.ok(AutoMovieGeometryVector3.distance(axis(hand!, 1, 0), { x: 0, y: 0, z: 1 }) < 1e-9);
  assert.ok(AutoMovieGeometryVector3.distance(shoulder!.position, { x: 0, y: 1, z: 0 }) < 1e-9);
  assert.ok(AutoMovieGeometryVector3.distance(axis(shoulder!, 0, 1), { x: 0, y: 1, z: 0 }) < 1e-9);
});

test("the mouth of a tube that lies pressed flat leads away from its cloth, on whichever side a layer lies", (): void => {
  const { value } = cutGarment({ sections: {}, garment: {
    ...base, spacing: 0.1,
    pieces: [{ ...rectangle("front"), runs: rectangle("front").runs.map((run) =>
      run.id === "left" || run.id === "right" ? { id: run.id, from: run.from, allowance: 0.1 } : run) }],
    seams: [{ id: "arm", a: [{ panel: "front", edge: "right", from: 0, to: 1 }], b: [{ panel: "front", edge: "left", from: 1, to: 0 }] }],
    sites: [{ type: "socket", id: "hand", depth: 0.5, at: { type: "opening", opening: "hem" } }],
  } });
  const { flat, particles, sites } = value!.topology!;
  // The sheet is 2 m wide, so it folds at its middle. Upside down, its layers enclose the other sign.
  for (const height of [0, 0.002, -0.002]) {
    const cloth: IAutoMovieVector3[] = [];
    for (const [i, { x, y }] of flat.entries()) cloth[particles[i]!] = { x: Math.min(x, 2 - x), y, z: x > 1 && x < 2 ? height : 0 };
    const hand = AutoMovieGeometryGarment.readSite(sites![0]!, (particle) => cloth[particle]!);
    assert.ok(hand, `${height}`);
    assert.ok(AutoMovieGeometryVector3.distance(AutoMovieGeometryQuaternion.rotateVector(hand.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 }) < 0.02, `${height}`);
  }
});

test("a pocket's depth follows a figure and a distance on its piece", (): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, figures: [{ id: "rise", value: 0.8 }],
    pieces: [{ ...rectangle("front"), points: [{ type: "point", id: "mouth", x: 0.25, y: 0.5 }] }],
    sites: [{ type: "socket", id: "pocket", at: { type: "line", piece: "front", points: ["mouth", { x: 0.75, y: 0.5 }] },
      depth: { at: 0, plus: { rise: 0.5 }, of: [{ measure: "x", from: { x: 0, y: 0 }, to: "mouth", times: 1 }] } }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.value.sites[0]!.depth, 0.65);
});

test("an opening passes a section wider than its cut only by its measured stretch", (): void => {
  const segments = (share?: number) => {
    const result = cutGarment({ sections: {}, garment: { ...base, passages: [{ opening: "hem", girth: 2.5,
      ...(share !== undefined && { stretch: { share, source: "test" } }) }] } });
    return result.success ? [] : result.errors.map((error) => error.segments);
  };
  assert.deepEqual(segments(), [["passages", 0]]);
  assert.deepEqual(segments(0.125), [["passages", 0]]);
  assert.deepEqual(segments(0.25), []);
  assert.deepEqual(segments(0), [["passages", 0, "stretch", "share"]]);
});

const pocket: IAutoMovieGarmentDeclaration.IPiece = {
  id: "pocket", grain: { x: 0, y: 1 },
  runs: [
    { id: "base", from: { x: 0, y: 0 }, allowance: 0 },
    { id: "right", from: { x: 0.5, y: 0 }, allowance: 0 },
    { id: "top", from: { x: 0.5, y: 0.5 }, allowance: 0, opening: "mouth" },
    { id: "left", from: { x: 0, y: 0.5 }, allowance: 0 },
  ],
};

test("a patch pocket keeps the cloth below whole, and a fold keeps its sign on a mirrored piece", (): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, pieces: [{ ...rectangle("front"), mirror: true }, pocket],
    folds: [{ id: "roll", piece: "front", points: [{ x: 0, y: 0.75 }, { x: 2, y: 0.75 }], degrees: 180 }],
    overlays: [{ id: "patch", runs: ["left", "base", "right"].map((edge) => ({ panel: "pocket", edge, from: 0, to: 1 })),
      onto: { piece: "front", points: [{ x: 1, y: 0.6 }, { x: 1, y: 0.1 }, { x: 1.5, y: 0.1 }, { x: 1.5, y: 0.6 }] } }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const { folds, overlays, topology } = result.value;
  assert.deepEqual(folds, [{ id: "roll", panel: "front", points: [{ x: -0, y: 0.75 }, { x: -2, y: 0.75 }], degrees: 180 }]);
  assert.deepEqual(overlays[0]!.points,
    [{ x: -1, y: 0.6 }, { x: -1, y: 0.1 }, { x: -1.5, y: 0.1 }, { x: -1.5, y: 0.6 }]);
  assert.equal(overlays[0]!.side, "outer");
  // Two loose rectangles, the fold's two ends and the pocket's four corners on the
  // cloth below: no particle is shared and both pieces keep their mass.
  assert.equal(new Set(topology!.particles).size, 14);
  const [patch] = topology!.overlays!;
  assert.equal(patch!.side, "outer");
  assert.deepEqual(patch!.above.map((v) => topology!.flat[v]), [{ x: 0, y: 0.5 }, { x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 0.5, y: 0.5 }]);
  assert.equal(patch!.below.length, 4);
  for (const [i, v] of patch!.below.entries()) {
    const [p, q] = [topology!.flat[v]!, overlays[0]!.points[i]!];
    assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 1e-12);
  }
  // The mouth closes along the three stitched sides, on the pocket's own cloth.
  const mouth = topology!.rims.find(({ names }) => names.includes("mouth"))!;
  assert.deepEqual([...mouth.names].sort(), ["mouth", "patch", "patch", "patch"]);
  assert.deepEqual([...mouth.particles].sort(), patch!.above.map((v) => topology!.particles[v]).sort());
  const [crease] = topology!.folds!;
  assert.equal(crease!.degrees, 180);
  assert.deepEqual(crease!.edges.map((edge) => edge.map((v) => topology!.flat[v]!.x + 0)), [[0, -2]]);
  assert.ok(Math.abs(topology!.masses.reduce((x: number, y: number): number => x + y, 0) - 3 * (2 + 0.25)) < 1e-12);
});

test("an overlay across a dart counts only the cloth and gives a seam at its end the station", (): void => {
  const front: IAutoMovieGarmentDeclaration.IPiece = { ...rectangle("front"),
    darts: [{ run: "top", at: 0.5, intake: 0.5, depth: 0.5 }],
    runs: rectangle("front").runs.map((run) => run.id === "right" ? { id: run.id, from: run.from, allowance: 0.1 } : run) };
  const beside: IAutoMovieGarmentDeclaration.IPiece = { ...rectangle("beside"),
    runs: rectangle("beside").runs.map((run) => run.id === "left" ? { id: run.id, from: run.from, allowance: 0.1 } : run) };
  // At 0.75 the dart takes a quarter of a metre, so the line crosses 1.25 m of cloth.
  const strap: IAutoMovieGarmentDeclaration.IPiece = { id: "strap", grain: { x: 0, y: 1 }, runs: [
    { id: "sewn", from: { x: 0, y: 0 }, allowance: 0 },
    { id: "end", from: { x: 1.25, y: 0 }, allowance: 0, opening: "end" },
    { id: "free", from: { x: 1.25, y: 0.1 }, allowance: 0, opening: "end" },
    { id: "start", from: { x: 0, y: 0.1 }, allowance: 0, opening: "end" },
  ] };
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, pieces: [front, beside, strap], spacing: 0.2,
    seams: [{ id: "join", a: [{ panel: "front", edge: "right", from: 0, to: 1 }],
      b: [{ panel: "beside", edge: "left", from: 1, to: 0 }] }],
    overlays: [{ id: "strap", runs: [{ panel: "strap", edge: "sewn", from: 0, to: 1 }],
      onto: { piece: "front", points: [{ x: 0.5, y: 0.75 }, { x: 2, y: 0.75 }] } }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const { flat, overlays, seams, panels, indices } = result.value.topology!;
  const [{ above, below }] = overlays as [NonNullable<typeof overlays>[number]];
  assert.equal(above.length, below.length);
  for (const [i, v] of below.entries()) {
    const { x, y } = flat[v]!;
    assert.equal(panels[v], "front");
    assert.ok(indices.includes(v) && Math.abs(y - 0.75) < 1e-11);
    // The cloth before a place, without the dart between 1.375 and 1.625.
    const along: number = x - 0.5 - (x > 1.5 ? 0.25 : 0);
    assert.ok(Math.abs(flat[above[i]!]!.x - along) < 1e-9, `${flat[above[i]!]!.x} and ${along}`);
    assert.ok(!i || flat[above[i]!]!.x - flat[above[i - 1]!]!.x <= 0.2 + 1e-9);
  }
  const join = seams.find(({ id }) => id === "join")!;
  assert.ok(join.a.includes(below.at(-1)!));
  assert.ok(join.b.some((v) => Math.abs(flat[v]!.y - 0.75) < 1e-11));
});

test("a fold across a dart lies on whole edges of the cloth and gives the sewn run its station", (): void => {
  const pieces: IAutoMovieGarmentDeclaration.IPiece[] = ["a", "b"].map((id) => {
    const p: IAutoMovieGarmentDeclaration.IPiece = rectangle(id);
    return { ...p, ...(id === "a" && { darts: [{ run: "top", at: 0.5, intake: 0.5, depth: 0.5 }] }),
      runs: p.runs.map((run) => run.id === (id === "a" ? "right" : "left")
        ? { id: run.id, from: run.from, allowance: 0.1 } : run) };
  });
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, pieces, spacing: 0.2,
    folds: [{ id: "roll", piece: "a", points: [{ x: 0, y: 0.77 }, { x: 2, y: 0.77 }], degrees: -90 }],
    seams: [{ id: "join", a: [{ panel: "a", edge: "right", from: 0, to: 1 }],
      b: [{ panel: "b", edge: "left", from: 1, to: 0 }] }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const topology = result.value.topology!;
  const { flat, indices } = topology;
  const sides: Set<string> = new Set(indices.map((v, i) => `${v}:${indices[i % 3 === 2 ? i - 2 : i + 1]}`));
  let length: number = 0;
  for (const [u, v] of topology.folds![0]!.edges) {
    // Both faces of the hinge exist, and both ends lie on the drawn line.
    assert.ok(sides.has(`${u}:${v}`) && sides.has(`${v}:${u}`));
    for (const w of [u, v]) assert.ok(Math.abs(flat[w]!.y - 0.77) < 1e-11);
    length += Math.abs(flat[u]!.x - flat[v]!.x);
  }
  // The dart is 0.5 wide at y = 1 and closes at y = 0.5.
  assert.ok(Math.abs(length - (2 - 0.5 * 0.54)) < 1e-9);
  assert.ok(topology.seams.find(({ id }) => id === "join")!.b.some((v) => Math.abs(flat[v]!.y - 0.77) < 1e-11));
});

test("a fold on a sewn run is the whole seam's, and the open edge beside it does not fold", (): void => {
  const pieces: IAutoMovieGarmentDeclaration.IPiece[] = ["a", "b"].map((id) => {
    const p: IAutoMovieGarmentDeclaration.IPiece = rectangle(id);
    return { ...p, runs: p.runs.map((run) => run.id === (id === "a" ? "right" : "left")
      ? { id: run.id, from: run.from, allowance: 0.1 } : run) };
  });
  const cut = (x: number): ReturnType<typeof cutGarment> => cutGarment({ sections: {}, garment: {
    ...base, pieces, spacing: 0.3,
    folds: [{ id: "roll", piece: "a", points: [{ x, y: 0 }, { x, y: 1 }], degrees: 180 }],
    seams: [{ id: "join", a: [{ panel: "a", edge: "right", from: 0, to: 1 }],
      b: [{ panel: "b", edge: "left", from: 1, to: 0 }] }],
  } });
  const result = cut(2);
  assert.ok(result.success, JSON.stringify(result));
  const { folds, particles, seams } = result.value.topology!;
  const at = (pairs: readonly (readonly [number, number])[]): string[] =>
    pairs.map((pair) => pair.map((v) => particles[v]!).sort((p, q) => p - q).join(":")).sort();
  const { a } = seams.find(({ id }) => id === "join")!;
  assert.deepEqual(at(folds![0]!.edges), at(a.slice(1).map((v, i): [number, number] => [a[i]!, v])));
  const open = cut(0);
  assert.ok(!open.success && open.errors[0]!.reason.includes("no cloth on both sides"), JSON.stringify(open));
  assert.deepEqual(open.errors.map(({ segments }) => segments), [["folds", 0]]);
  assert.deepEqual(open.value!.folds, []);
  assert.equal(open.value!.topology!.seams.length, 1);
});

test("a fold that names curved sewn runs follows their whole seam", (): void => {
  const curved = (id: string, up: number): IAutoMovieGarmentDeclaration.IPiece => ({
    id, grain: { x: 0, y: 1 }, runs: [
      { id: "first", from: { x: -1, y: 0 }, bend: { x: -0.5, y: 0.3 }, segments: 8, allowance: 0 },
      { id: "second", from: { x: 0, y: 0.2 }, bend: { x: 0.5, y: 0.3 }, segments: 8, allowance: 0 },
      { id: "end", from: { x: 1, y: 0 }, allowance: 0, opening: "rim" },
      { id: "far", from: { x: 1, y: up }, allowance: 0, opening: "rim" },
      { id: "start", from: { x: -1, y: up }, allowance: 0, opening: "rim" },
    ],
  });
  // The other piece lies below the same curve, so its outline runs the other way.
  const below: IAutoMovieGarmentDeclaration.IPiece = { ...curved("b", 0), runs: [
    { id: "base", from: { x: -1, y: -1 }, allowance: 0, opening: "rim" },
    { id: "right", from: { x: 1, y: -1 }, allowance: 0, opening: "rim" },
    { id: "second", from: { x: 1, y: 0 }, bend: { x: 0.5, y: 0.3 }, segments: 8, allowance: 0 },
    { id: "first", from: { x: 0, y: 0.2 }, bend: { x: -0.5, y: 0.3 }, segments: 8, allowance: 0 },
    { id: "left", from: { x: -1, y: 0 }, allowance: 0, opening: "rim" },
  ] };
  const cut = (runs: readonly string[]): ReturnType<typeof cutGarment> => cutGarment({ sections: {}, garment: {
    ...base, pieces: [curved("a", 1), below], spacing: 0.2,
    folds: [{ id: "roll", piece: "a", points: { runs }, degrees: 180 }],
    seams: ["first", "second"].map((edge) => ({ id: edge, a: [{ panel: "a", edge, from: 0, to: 1 }], b: [{ panel: "b", edge, from: 1, to: 0 }] })),
  } });
  for (const runs of [["first", "second"], ["second", "first"]]) {
    const result = cut(runs);
    assert.ok(result.success, JSON.stringify(result));
    const { folds, particles, seams } = result.value.topology!;
    const at = (pairs: readonly (readonly [number, number])[]): string[] =>
      pairs.map((pair) => pair.map((v) => particles[v]!).sort((p, q) => p - q).join(":")).sort();
    assert.deepEqual(at(folds![0]!.edges),
      at(seams.flatMap(({ a }) => a.slice(1).map((v, i): [number, number] => [a[i]!, v]))));
  }
  for (const [runs, reason] of [[["hem"], /has not/], [["first", "end"], /do not meet/]] as const) {
    const result = cut(runs);
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments, ["folds", 0]);
    assert.match(result.errors[0]!.reason, reason);
  }
});

test("a button stands at a solved place of a piece that is mirrored", (): void => {
  const result = cutGarment({ sections: {}, garment: { ...base, pieces: [rectangle("a"), { ...rectangle("b"), mirror: true }],
    figures: [{ id: "middle", value: { type: "sum", values: [0.25, 0.5] } }],
    closures: [{ id: "button", left: { panel: "a", point: { x: { at: 0, plus: { middle: 1 } }, y: 0.5 } },
      right: { panel: "b", point: { x: { at: 0, plus: { middle: 2 } }, y: 0.5 } } }] } });
  assert.ok(result.success, JSON.stringify(result));
  const { flat, closures } = result.value.topology!;
  assert.deepEqual([flat[closures![0]!.left], flat[closures![0]!.right]], [{ x: 0.75, y: 0.5 }, { x: -1.5, y: 0.5 }]);
});

test("a fold without an angle, a piece on itself and an unsewn pocket side are told at their field beside the cut", (): void => {
  const line = [{ x: 0.5, y: 0.5 }, { x: 1, y: 0.5 }];
  const side = (edge: string) => ({ panel: "pocket", edge, from: 0, to: 1 });
  const rows: readonly (readonly [Partial<ICutInput["garment"]>, readonly (string | number)[], RegExp])[] = [
    [{ folds: [{ id: "f", piece: "front", points: line, degrees: 0 }] }, ["folds", 0], /other than zero/],
    [{ folds: [{ id: "f", piece: "front", points: [line[0]!, { x: 3, y: 0.5 }], degrees: 90 }] }, ["folds", 0], /outside piece front/],
    [{ pieces: [rectangle("front"), rectangle("pocket")], overlays: [{ id: "o", runs: [side("left")], onto: { piece: "pocket", points: line } }] },
      ["overlays", 0], /onto itself/],
    [{ pieces: [rectangle("front"), pocket], overlays: [{ id: "o", runs: [side("left"), side("base")],
      onto: { piece: "front", points: line } }] }, ["seams"], /Unsewn edge pocket\.right/],
  ];
  for (const [change, segments, reason] of rows) {
    const result: ReturnType<typeof cutGarment> = cutGarment({
      sections: {}, garment: { ...base, pieces: [rectangle("front")], ...change },
    });
    assert.ok(!result.success);
    assert.ok(result.value?.topology);
    assert.deepEqual(result.errors.map((error) => error.segments), [segments]);
    assert.match(result.errors[0]!.reason, reason);
  }
});

test.each([
  [{ type: "ledge", id: "s", at: { type: "run", piece: "front", run: "none" } }, /unknown run front\.none/],
  [{ type: "ledge", id: "s", at: { type: "run", piece: "front", run: "top", from: 0.5, to: 0.5 } }, /increasing stretch/],
  [{ type: "ledge", id: "s", at: { type: "line", piece: "front", points: [{ x: 1, y: 0.5 }, { x: 3, y: 0.5 }] } }, /outside piece front/],
  [{ type: "surface", id: "s", at: { type: "line", piece: "front",
    points: [{ x: 0.1, y: 0.1 }, { x: 0.1, y: 0.6 }, { x: 0.6, y: 0.1 }] } }, /counterclockwise/],
  [{ type: "socket", id: "s", depth: 0.2, at: { type: "opening", opening: "none" } }, /unknown opening none/],
  [{ type: "ledge", id: "s", at: { type: "line", piece: "front", points: [{ x: 1.5, y: 0 }, { x: 0.5, y: 0 }] } }, /no cloth to its left/],
] as const satisfies readonly (readonly [IAutoMovieGarmentSite, RegExp])[])("a site off the cut is left out by name", (site, reason): void => {
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: { ...base, sites: [site] } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments), [["sites", 0]]);
  assert.match(result.errors[0]!.reason, reason);
  assert.deepEqual(result.value!.sites, []);
  assert.ok(result.value!.topology);
});

test("a size outside its range is cut as it is stated, and what follows from it is told as a warning", (): void => {
  const result = cutGarment({ sections: {}, garment: { ...base,
    figures: [{ id: "width", value: 2 }],
    limits: [{ path: "width", value: { at: 0, plus: { width: 1 } }, maximum: 1.5, reason: "The cloth is 1.5 m wide." }],
    sites: [{ type: "socket", id: "s", depth: 0.2, at: { type: "opening", opening: "none" } }],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments, value }) => [segments, value]), [[["width"], 2]]);
  assert.deepEqual(result.warnings!.map(({ segments, severity }) => [segments, severity]), [[["sites", 0], "warning"]]);
  assert.equal(result.value!.outlines[0]!.grossArea, 2);
  assert.ok(result.value!.topology);
});

test("a range that asks for a warning strains nothing that comes after it", (): void => {
  const result = cutGarment({ sections: {}, garment: { ...base,
    limits: [{ path: "width", value: 2, maximum: 1.5, severity: "warning", reason: "The cloth is 1.5 m wide." }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(result.warnings!.map(({ segments, value, severity }) => [segments, value, severity]), [[["width"], 2, "warning"]]);
  const fault = cutGarment({ sections: {}, garment: { ...base,
    limits: [{ path: "width", value: 2, maximum: 1.5, severity: "warning", reason: "The cloth is 1.5 m wide." }],
    sites: [{ type: "socket", id: "s", depth: 0.2, at: { type: "opening", opening: "none" } }],
  } });
  assert.ok(!fault.success);
  assert.deepEqual(fault.errors.map(({ segments }) => segments), [["sites", 0]]);
});

test("a hold without a rim, a mouth in separate parts and a seam that does not fit are left out alone", (): void => {
  const front = rectangle("front");
  const split: IAutoMovieGarmentDeclaration.IPiece = { ...front, runs: front.runs.map((run) =>
    run.id === "left" || run.id === "right" ? { ...run, opening: "side" } : run) };
  const parts = cutGarment({ sections: {}, garment: { ...base, pieces: [split],
    holds: [{ opening: "none" }, { opening: "waist", depth: -1 }],
    sites: [
      { type: "socket", id: "side", depth: 0.2, at: { type: "opening", opening: "side" } },
      { type: "socket", id: "hem", depth: 0.2, at: { type: "opening", opening: "hem" } },
    ],
  } });
  assert.ok(!parts.success);
  assert.deepEqual(parts.errors.map(({ segments }) => segments), [["holds", 0], ["holds", 1, "depth"], ["sites", 0]]);
  assert.match(parts.errors[2]!.reason, /separate parts/);
  assert.deepEqual(parts.value!.holds, [{ opening: "waist" }]);
  assert.deepEqual(parts.value!.sites.map(({ id }) => id), ["hem"]);
  assert.deepEqual(parts.value!.topology!.sites!.map(({ id }) => id), ["hem"]);

  const sewn = (id: string, run: string): IAutoMovieGarmentDeclaration.IPiece => ({ ...rectangle(id), runs: rectangle(id).runs.map(
    (one) => one.id === run ? { id: one.id, from: one.from, allowance: 0.1 } : one) });
  // The right side is one metre long and the base two.
  const seam = cutGarment({ sections: {}, garment: { ...base, pieces: [sewn("a", "right"), sewn("b", "base")],
    seams: [{ id: "join", a: [{ panel: "a", edge: "right", from: 0, to: 1 }], b: [{ panel: "b", edge: "base", from: 1, to: 0 }] }],
  } });
  assert.ok(!seam.success);
  assert.deepEqual(seam.errors.map(({ segments }) => segments), [["seams", 0]]);
  assert.deepEqual(seam.value!.seams, []);
  const { rims } = seam.value!.topology!;
  assert.equal(rims.length, 2);
  assert.ok(rims.every(({ names }) => names.includes("join")));
});

test("lengths that no unknown meets leave the pieces at its last value", (): void => {
  const result = cutGarment({ sections: {}, garment: { ...base,
    unknowns: [{ id: "width", from: 0.75, below: 2 }],
    solve: [{ unknowns: ["width"], lengths: [{ runs: [{ piece: "front", run: "right" }], equals: 2 }] }],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["pieces"]]);
  assert.equal(result.value!.solution.width, 0.75);
  assert.ok(result.value!.topology);
});

test("of different values at one least key the first is taken", (): void => {
  const result = cutGarment({ sections: {}, garment: { ...base,
    figures: [{ id: "tie", value: { type: "leastBy", values: [{ by: 1, value: 3 }, { by: 1, value: 4 }] } }],
  } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["figures", 0, "value", "values"]]);
  assert.equal(result.value!.solution.tie, 3);
});

test("a coordinate reads which way a curve goes at a point on it", (): void => {
  const { runs, ...piece } = rectangle("front");
  // At three quarters of this arch each metre forward goes one down.
  const curve = { from: { x: 0, y: 0 }, bend: { x: 1, y: 2 }, to: { x: 2, y: 0 } };
  const cut = cutGarment({ sections: {}, garment: { ...base, pieces: [{
    ...piece,
    points: [{ type: "cross", id: "on", curve, x: 1.5 }],
    runs: runs.map((run) => run.id === "top"
      ? { ...run, from: { x: 2, y: { at: 1, of: [{ measure: "heading", at: "on", times: -1 / 45 }] } } }
      : run),
  }] } });
  const top = cut.value!.pattern.panels[0]!.edges.find(({ id }) => id === "top")!;
  assert.ok(Math.abs(top.points[0]!.y - 2) < 1e-12, String(top.points[0]!.y));
});

test("a quadratic station uses arc length and refuses two crossings", (): void => {
  const control = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }];
  assert.equal(cutParameter(control, "fraction", 0.25), 0.5);
  assert.equal(cutParameter([{ x: 1, y: 0 }, { x: -1, y: 1 }, { x: 1, y: 2 }], "x", 0.25), undefined);
});

test("a piece with a finer spacing passes it to its seam, and leaves the rest of its neighbour coarse", (): void => {
  const pieces: IAutoMovieGarmentDeclaration.IPiece[] = ["a", "b"].map((id) => {
    const p: IAutoMovieGarmentDeclaration.IPiece = rectangle(id);
    return { ...p, ...(id === "a" && { spacing: 0.1 }), runs: p.runs.map((run) => run.id === (id === "a" ? "right" : "left")
      ? { id: run.id, from: run.from, allowance: 0.1 } : run) };
  });
  const result: ReturnType<typeof cutGarment> = cutGarment({ sections: {}, garment: {
    ...base, pieces, spacing: 0.4, seams: [{ id: "join", a: [{ panel: "a", edge: "right", from: 0, to: 1 }],
      b: [{ panel: "b", edge: "left", from: 1, to: 0 }] }],
  } });
  assert.ok(result.success, JSON.stringify(result));
  const { flat, indices, panels, seams } = result.value.topology!;
  const lengths: Record<string, number[]> = { a: [], b: [] };
  for (const [i, v] of indices.entries()) {
    const w: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    lengths[panels[v]!]!.push(Math.hypot(flat[v]!.x - flat[w]!.x, flat[v]!.y - flat[w]!.y));
  }
  // The bound that refinePlanarMesh derives for straight sides.
  assert.ok(Math.max(...lengths.a!) <= 1.87 * 0.1);
  assert.ok(Math.max(...lengths.b!) > 0.2 && Math.max(...lengths.b!) <= 1.87 * 0.4);
  // One metre of seam.
  assert.equal(seams[0]!.a.length, 11);
  const told = cutGarment({ sections: {}, garment: { ...base, pieces: [{ ...rectangle("a"), spacing: 0 }] } });
  assert.ok(!told.success);
  assert.deepEqual(told.errors.map(({ segments }) => segments), [["pieces", 0, "spacing"]]);
  assert.ok(told.value!.topology);
});

test("the cut names the corners of its free edges and its finishes, and leaves out a finish of no edge", (): void => {
  const pieces: IAutoMovieGarmentDeclaration.IPiece[] = ["a", "b"].map((id) => {
    const p: IAutoMovieGarmentDeclaration.IPiece = rectangle(id);
    return { ...p, runs: p.runs.map((run) => run.id === (id === "a" ? "right" : "left")
      ? { id: run.id, from: run.from, allowance: 0.1 } : run) };
  });
  const garment = { ...base, pieces, spacing: 0.4, seams: [{ id: "join", a: [{ panel: "a", edge: "right", from: 0, to: 1 }],
    b: [{ panel: "b", edge: "left", from: 1, to: 0 }] }] };
  const result = cutGarment({ sections: {}, garment: { ...garment, finishes: [{ opening: "hem", plies: 3 }] } });
  assert.ok(result.success, JSON.stringify(result));
  const { corners, finishes, flat, particles } = result.value.topology!;
  // The hem and the waist run on across the seam. Only the four outer corners turn.
  const places: string[] = corners!.map((corner) => {
    const v: number = particles.indexOf(corner);
    return `${flat[v]!.x + 0}:${flat[v]!.y + 0}`;
  });
  assert.deepEqual(places.sort(), ["0:0", "0:1", "2:0", "2:1"]);
  assert.deepEqual(finishes, [{ opening: "hem", plies: 3 }]);
  const finish = (rows: { opening: string; plies: number }[]) => {
    const told = cutGarment({ sections: {}, garment: { ...garment, finishes: rows } });
    assert.ok(!told.success);
    return { at: told.errors.map(({ segments }) => [...segments]), kept: told.value!.topology!.finishes };
  };
  assert.deepEqual(finish([{ opening: "cuff", plies: 0 }]),
    { at: [["finishes", 0, "opening"], ["finishes", 0, "plies"]], kept: undefined });
  assert.deepEqual(finish([{ opening: "hem", plies: 1 }, { opening: "hem", plies: 3 }]),
    { at: [["finishes", 1, "opening"]], kept: [{ opening: "hem", plies: 1 }] });
});

describe("openings inside a piece", (): void => {
  const mouth: IAutoMovieGarmentDeclaration.IOpening = {
    id: "mouth", from: { x: 0.7, y: 0.6 }, to: { x: 1.3, y: 0.6 },
    legs: [
      { id: "upper", allowance: 0.01, opening: "slit" },
      { id: "lower", allowance: 0.01, opening: "slit", through: [{ x: 1, y: 0.58 }] },
    ],
  };
  const hanging: IAutoMovieGarmentDeclaration.IOpening = {
    ...mouth, legs: [{ id: "upper", allowance: 0.01 }, mouth.legs[1]],
  };
  const bag: IAutoMovieGarmentDeclaration.IPiece = {
    id: "bag", grain: { x: 0, y: 1 }, runs: [
      { id: "base", from: { x: 0, y: 0 }, allowance: 0 },
      { id: "right", from: { x: 0.6, y: 0 }, allowance: 0 },
      { id: "top", from: { x: 0.6, y: 0.3 }, allowance: 0 },
      { id: "left", from: { x: 0, y: 0.3 }, allowance: 0 },
    ],
  };
  const cut = (openings: readonly IAutoMovieGarmentDeclaration.IOpening[], change: Partial<ICutInput["garment"]> = {}, mirror = false) =>
    cutGarment({ sections: {}, garment: { ...base, density: 1, ...change,
      pieces: [{ ...rectangle("front"), openings, mirror }, ...(change.pieces ?? [])] } });
  const weigh = ({ masses }: { masses: readonly number[] }): number => masses.reduce((sum, mass) => sum + mass, 0);

  it.each([undefined, 0.3, 0.05])("leaves the cloth of a slit out and gives it a rim of its own at spacing %s", (spacing) => {
    for (const mirror of [false, true]) {
      const result = cut([mouth], spacing === undefined ? {} : { spacing }, mirror);
      assert.ok(result.success, JSON.stringify(result));
      assert.equal(result.warnings, undefined);
      const topology = result.value.topology!;
      assert.ok(Math.abs(weigh(topology) - (2 - 0.006)) < 1e-9);
      assert.equal(topology.rims.length, 2);
      const rim = topology.rims.find(({ names }) => names[0] === "slit")!;
      assert.ok(rim.names.every((name) => name === "slit"));
      const edges: Set<string> = new Set();
      for (const [i, from] of topology.indices.entries())
        edges.add([from, topology.indices[i % 3 === 2 ? i - 2 : i + 1]!].sort((a, b) => a - b).join(":"));
      // One sheet with one hole: vertices less edges plus faces are none.
      assert.equal(topology.masses.length - edges.size + topology.indices.length / 3, 0);
      // Each lip has its cloth to the left: above the upper one, below the lower one.
      const [{ lips }] = result.value.pattern.panels[0]!.openings as [IAutoMovieGarmentPanelOpening];
      for (const { id, points } of lips)
        assert.equal(Math.sign(points.at(-1)!.x - points[0]!.x), id === "upper" ? 1 : -1);
    }
  });

  it("keeps the drawn shape of an eyelet that is smaller than the spacing", () => {
    const arc = (id: string, y: number): IAutoMovieGarmentDeclaration.ILip =>
      ({ id, allowance: 0, opening: "eye", bend: { x: 1.01, y }, segments: 8 });
    const result = cut([{ id: "eye", from: { x: 1, y: 0.5 }, to: { x: 1.02, y: 0.5 }, legs: [arc("over", 0.52), arc("under", 0.48)] }], { spacing: 0.3 });
    assert.ok(result.success, JSON.stringify(result));
    assert.equal(result.value.topology!.rims.find(({ names }) => names[0] === "eye")!.particles.length, 16);
  });

  it.each([0, 0.01])("hangs a bag from the upper lip with %s m allowance, and a line across the opening ends at the lips", (allowance) => {
    const result = cut([{ ...hanging, legs: [{ ...hanging.legs[0], allowance }, hanging.legs[1]] }], {
      pieces: [bag],
      seams: [{ id: "hang", a: [{ panel: "front", edge: "upper", from: 0, to: 1 }], b: [{ panel: "bag", edge: "top", from: 1, to: 0 }] }],
      overlays: [{ id: "sides", side: "inner", runs: ["left", "base", "right"].map((edge) => ({ panel: "bag", edge, from: 0, to: 1 })),
        onto: { piece: "front", points: [{ x: 0.7, y: 0.6 }, { x: 0.7, y: 0.3 }, { x: 1.3, y: 0.3 }, { x: 1.3, y: 0.6 }] } }],
      folds: [{ id: "press", piece: "front", points: [{ x: 1, y: 0 }, { x: 1, y: 1 }], degrees: 10 }],
      sites: [{ type: "ledge", id: "lip", at: { type: "run", piece: "front", run: "upper" } }],
    });
    assert.ok(result.success, JSON.stringify(result));
    const topology = result.value.topology!;
    const { a, b } = topology.seams.find(({ id }) => id === "hang")!;
    // Only the upper lip has a seam allowance. Each adjacent triangle gives
    // one third of its area to each corner under the pressed seam.
    let turned: number = 0;
    if (allowance > 0) {
      const lip = new Set(a);
      for (const [i, count] of topology.plies!.entries())
        assert.equal(count, lip.has(i) ? 2 : 1);
      for (let i: number = 0; i < topology.indices.length; i += 3) {
        const triangle = topology.indices.slice(i, i + 3);
        const [p, q, r] = triangle.map((v) => topology.flat[v]!);
        const area = Math.abs(p!.x * (q!.y - r!.y) + q!.x * (r!.y - p!.y) + r!.x * (p!.y - q!.y)) / 2;
        turned += area * triangle.filter((v) => lip.has(v)).length / 3;
      }
      assert.ok(turned > 0);
    }
    assert.ok(Math.abs(weigh(topology) - (2 - 0.006 + 0.18 + turned)) < 1e-9);
    // The line across the piece gives the upper lip a station, and the bag receives it.
    assert.deepEqual(b.map((v) => Math.round(topology.flat[v]!.x * 1e6) / 1e6), [0, 0.3, 0.6]);
    for (const [i, v] of a.entries()) assert.equal(topology.particles[v], topology.particles[b[i]!]);
    const [sides] = topology.overlays!;
    for (const [i, v] of sides!.above.entries())
      assert.notEqual(topology.particles[v], topology.particles[sides!.below[i]!]);
    const rim = topology.rims.find(({ names }) => names.includes("slit"))!;
    assert.deepEqual([...new Set(rim.names)].sort(), ["sides", "slit"]);
    const heights: number[] = topology.folds![0]!.edges.flat().map((v) => topology.flat[v]!.y);
    assert.ok(heights.every((y) => y <= 0.58 + 1e-9 || y >= 0.6 - 1e-9));
    assert.equal(topology.sites!.length, 1);
  });

  it("leaves out an opening that meets something else with what hangs on it, and cuts the rest", () => {
    const seams = [{ id: "hang", a: [{ panel: "front", edge: "upper", from: 0, to: 1 }], b: [{ panel: "bag", edge: "top", from: 1, to: 0 }] }];
    const closed: IAutoMovieGarmentDeclaration.IPiece = { ...bag,
      runs: bag.runs.map((run) => run.id === "top" ? run : { ...run, opening: "bag" }) };
    for (const [openings, reason] of [
      [[{ ...hanging, to: { x: 2.1, y: 0.6 } }], /does not lie inside the outline/],
      [[{ ...hanging, legs: [hanging.legs[0], { ...hanging.legs[1], through: [{ x: 1, y: 0.6 }] }] }], /encloses no area/],
      [[{ id: "other", from: { x: 1, y: 0.5 }, to: { x: 1, y: 0.7 }, legs: [
        { id: "one", allowance: 0, opening: "other" }, { id: "two", allowance: 0, opening: "other", through: [{ x: 1.02, y: 0.6 }] },
      ] }, hanging], /meets the opening other/],
    ] as [IAutoMovieGarmentDeclaration.IOpening[], RegExp][]) {
      const result = cut(openings, { pieces: [closed], seams,
        folds: [{ id: "press", piece: "bag", points: { runs: ["top"] }, degrees: 180 }],
        finishes: [{ opening: "slit", plies: 2 }],
        sites: [{ type: "socket", id: "hand", depth: 0.1, at: { type: "opening", opening: "slit" } }] });
      assert.ok(result.success, JSON.stringify(result));
      const [told] = result.warnings!;
      // The fold along the bag's edge has no cloth beyond it now.
      assert.deepEqual(result.warnings!.map(({ segments, severity }) => [segments, severity]),
        [[["pieces", 0, "openings", openings.length - 1], "warning"], [["folds", 0], "warning"]]);
      assert.deepEqual(result.value.folds, []);
      assert.match(told!.reason, reason);
      assert.match(told!.reason, /with the seam hang/);
      const [front, pouch] = result.value.pattern.panels;
      assert.equal(front!.openings?.length ?? 0, openings.length - 1);
      assert.match(told!.reason, /sewn to bag\.top there, which stays open/);
      assert.deepEqual(pouch!.edges.find(({ id }) => id === "top")!.loose, [{ from: 0, to: 1, opening: "front.mouth" }]);
      assert.equal(result.value.topology!.seams.length, 0);
      assert.equal(result.value.topology!.sites, undefined);
    }
  });

  it("cascades a dropped opening seam to the attached bag overlay onto the same piece", () => {
    const result = cut([{ ...hanging, to: { x: 2.1, y: 0.6 } }], {
      pieces: [bag],
      seams: [{ id: "hang", a: [{ panel: "front", edge: "upper", from: 0, to: 1 }], b: [{ panel: "bag", edge: "top", from: 1, to: 0 }] }],
      overlays: [{
        id: "sides",
        side: "inner",
        runs: ["left", "base", "right"].map((edge) => ({ panel: "bag", edge, from: 0, to: 1 })),
        // Deliberately extends past the piece edge alongside the invalid opening: must be dropped with the opening.
        onto: { piece: "front", points: [{ x: 0.7, y: 0.6 }, { x: 0.7, y: 0.3 }, { x: 2.1, y: 0.3 }, { x: 2.1, y: 0.6 }] },
      }],
    });
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(result.value.overlays, []);
    assert.equal(result.value.topology!.seams.length, 0);
    assert.equal(result.value.topology!.overlays, undefined);
    assert.match(result.warnings![0]!.reason, /with the seam hang, with the overlay sides/);
    const pouch = result.value.pattern.panels.find(({ id }) => id === "bag")!;
    for (const edge of ["top", "left", "base", "right"])
      assert.deepEqual(pouch.edges.find(({ id }) => id === edge)!.loose, [{ from: 0, to: 1, opening: "front.mouth" }]);
  });

  it("leaves only the stretch open that the lost seam held, and keeps the seam beside it", () => {
    const loose = (one: IAutoMovieGarmentDeclaration.IPiece, sewn: string): IAutoMovieGarmentDeclaration.IPiece =>
      ({ ...one, runs: one.runs.map((run) => run.id === sewn ? run : { ...run, opening: "free" }) });
    const tab: IAutoMovieGarmentDeclaration.IPiece = { ...bag, id: "tab",
      runs: bag.runs.map((run) => ({ ...run, from: { x: (run.from as IAutoMovieVector2).x / 2, y: (run.from as IAutoMovieVector2).y } })) };
    const result = cut([{ ...hanging, to: { x: 2.1, y: 0.6 } }], { spacing: 0.1, pieces: [loose(bag, "top"), loose(tab, "base")], seams: [
      { id: "hang", ease: "spread", a: [{ panel: "front", edge: "upper", from: 0, to: 1 }], b: [{ panel: "bag", edge: "top", from: 1, to: 0.5 }] },
      { id: "join", a: [{ panel: "tab", edge: "base", from: 0, to: 1 }], b: [{ panel: "bag", edge: "top", from: 0.5, to: 0 }] },
    ] });
    assert.ok(result.success, JSON.stringify(result));
    const { rims, seams } = result.value.topology!;
    assert.deepEqual(seams.map(({ id }) => id), ["join"]);
    const rim = rims.find(({ names }) => names.includes("front.mouth"))!;
    assert.deepEqual([...new Set(rim.names)].sort(), ["free", "front.mouth"]);
    assert.equal(rim.names.filter((name) => name === "front.mouth").length, 3);
  });

  it("publishes the loops inside the outline for the flat pattern", () => {
    const lens: IAutoMovieGarmentDeclaration.IInnerDart = {
      id: "waist", from: { x: 0.4, y: 0.2 }, to: { x: 0.4, y: 0.8 },
      legs: [{ through: [{ x: 0.3, y: 0.5 }] }, { through: [{ x: 0.5, y: 0.5 }] }],
    };
    const result = cutGarment({ sections: {}, garment: { ...base, pieces: [{ ...rectangle("front"), openings: [mouth], innerDarts: [lens] }] } });
    assert.ok(result.success, JSON.stringify(result));
    const [outline] = result.value.outlines;
    assert.deepEqual(outline!.holes!.map((loop) => loop.length), [3, 4]);
    assert.equal(outline!.grossArea, 2);
  });
});

describe("darts of any outline", (): void => {
  const lens: IAutoMovieGarmentDeclaration.IInnerDart = {
    id: "waist", from: { x: 1, y: 0.2 }, to: { x: 1, y: 0.8 },
    legs: [{ through: [{ x: 0.9, y: 0.5 }] }, { through: [{ x: 1.1, y: 0.5 }] }],
  };
  const cut = (change: Partial<IAutoMovieGarmentDeclaration.IPiece>, spacing?: number) => cutGarment({ sections: {}, garment: {
    ...base, density: 1, pieces: [{ ...rectangle("front"), ...change }], ...(spacing && { spacing }),
  } });

  it.each([undefined, 0.3, 0.05])("sews a dart inside the piece closed at spacing %s", (spacing) => {
    for (const mirror of [false, true]) {
      const result = cut({ mirror, innerDarts: [lens] }, spacing);
      assert.ok(result.success, JSON.stringify(result));
      const { masses, particles, indices, seams } = result.value.topology!;
      // Two square metres less a lens 0.6 long and 0.2 wide.
      assert.ok(Math.abs(masses.reduce((sum, mass) => sum + mass, 0) - 1.94) < 1e-9);
      assert.deepEqual(seams.map(({ id }) => id), ["front.dart.waist"]);
      const edges: Map<string, number> = new Map();
      for (let i: number = 0; i < indices.length; ++i) {
        const next: number = i % 3 === 2 ? i - 2 : i + 1;
        const key: string = [particles[indices[i]!]!, particles[indices[next]!]!].sort((a, b) => a - b).join(":");
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
      // One sheet without a hole: vertices less edges plus faces are one.
      assert.equal(masses.length - edges.size + indices.length / 3, 1);
    }
  });

  it("cuts a dart of a run to a stated tip along bent legs", () => {
    const bend = (x: number): IAutoMovieGarmentDeclaration.ILeg => ({ bend: { x, y: 0.75 }, segments: 16 });
    const result = cut({ darts: [{ run: "top", at: 1, intake: 0.4, tip: { x: 1, y: 0.5 }, legs: [bend(1.05), bend(0.95)] }] });
    assert.ok(result.success, JSON.stringify(result));
    const [dart] = result.value.pattern.panels[0]!.darts!;
    assert.deepEqual(dart!.apex, { x: 1, y: 0.5 });
    assert.deepEqual(dart!.legs!.map(({ points }) => points.length), [17, 17]);
    assert.equal(result.value.topology!.seams[0]!.a.length, 17);
  });

  it("refuses legs that do not fit, a dart off the cloth and one over another", () => {
    for (const [innerDarts, reason] of [
      [[{ ...lens, legs: [{}, lens.legs[1]] }], /has legs of/],
      [[{ ...lens, to: { x: 1, y: 1.2 } }], /does not lie on the cloth/],
      [[lens, { ...lens, id: "other", from: { x: 1.05, y: 0.2 }, to: { x: 1.05, y: 0.8 }, ease: "spread" }], /does not lie on the cloth/],
    ] as const) {
      const result = cut({ innerDarts: innerDarts as readonly IAutoMovieGarmentDeclaration.IInnerDart[] });
      assert.ok(!result.success);
      assert.match(result.errors[0]!.reason, reason);
    }
    assert.ok(cut({ innerDarts: [{ ...lens, legs: [{}, lens.legs[1]], ease: "spread" }] }).success);
  });
});

test("fitted nonlinear seam converges within cutStitch near tolerance without ease mismatch", (): void => {
  const height: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { rise: 1 } };
  const result = cutGarment({
    sections: {},
    garment: {
      ...base,
      unknowns: [{ id: "rise", from: 0.4, above: 0.05, below: 3 }],
      solve: [
        {
          unknowns: ["rise"],
          lengths: [
            {
              runs: [{ piece: "front", run: "side" }],
              equals: { runs: [{ piece: "back", run: "side" }] },
            },
          ],
        },
      ],
      pieces: [
        {
          id: "front",
          grain: { x: 0, y: 1 },
          runs: [
            { id: "hem", from: { x: 0, y: 0 }, allowance: 0.01, opening: "hem" },
            {
              id: "side",
              from: { x: 0.5, y: 0 },
              segments: 12,
              bend: [{ x: 0.72, y: 0.35 }, { x: 0.58, y: height }],
              allowance: 0.01,
            },
            { id: "waist", from: { x: 0.5, y: height }, allowance: 0.01, opening: "waist" },
            { id: "centre", from: { x: 0, y: height }, allowance: 0.01, opening: "centre" },
          ],
        },
        {
          id: "back",
          grain: { x: 0, y: 1 },
          runs: [
            { id: "hem", from: { x: 0, y: 0 }, allowance: 0.01, opening: "hem" },
            { id: "centre", from: { x: 0.5, y: 0 }, allowance: 0.01, opening: "centre" },
            { id: "waist", from: { x: 0.5, y: 1.1 }, allowance: 0.01, opening: "waist" },
            { id: "side", from: { x: 0, y: 1.1 }, allowance: 0.01 },
          ],
        },
      ],
      seams: [
        {
          id: "outseam",
          a: [{ panel: "front", edge: "side", from: 0, to: 1 }],
          b: [{ panel: "back", edge: "side", from: 1, to: 0 }],
        },
      ],
    },
  });
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.value.topology!.seams.length, 1);
  // Residual between fitted curved front side and straight back side stays at weld rounding.
  const frontSide = result.value.pattern.panels[0]!.edges.find(({ id }) => id === "side")!.points;
  let frontLength: number = 0;
  for (let i: number = 1; i < frontSide.length; ++i)
    frontLength += Math.hypot(
      frontSide[i]!.x - frontSide[i - 1]!.x,
      frontSide[i]!.y - frontSide[i - 1]!.y,
    );
  assert.ok(Math.abs(frontLength - 1.1) <= 1e-11, `${frontLength}`);
});
