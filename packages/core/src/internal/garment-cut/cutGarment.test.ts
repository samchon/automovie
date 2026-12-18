import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentDeclaration as Declaration,
  IAutoMovieGarmentCut,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "./cutGarment";
import { fitGarmentTangents } from "./fitGarmentTangents";

/** A tube of two panels 0.3 wide and 0.4 high, the back mirrored. */
const tube: Declaration = {
  name: "tube",
  density: 0.2,
  pieces: (["front", "back"] as const).map((id): Declaration.IPiece => ({
    id,
    grain: { x: 0, y: 1 },
    mirror: id === "back",
    placement: {
      pivot: { x: 0.1, y: 0.4 },
      translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 },
      turn: { y: id === "front" ? 0 : 180 },
    },
    runs: [
      { id: "hem", from: { x: 0, y: 0 }, segments: 6, allowance: 0.02, opening: "hem" },
      {
        id: "right",
        from: { x: 0.3, y: 0 },
        allowance: 0.01,
        notches: [{ id: `${id}.hip`, at: 0.25 }],
      },
      { id: "waist", from: { x: 0.3, y: 0.4 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: 0, y: 0.4 }, allowance: 0.01 },
    ],
  })),
  seams: [],
};

const sewn: Declaration = {
  ...tube,
  pieces: tube.pieces.map((piece) => ({
    ...piece,
    runs: piece.runs.map((run) => ({ ...run, notches: [] })),
  })),
  seams: ["left", "right"].map((edge) => ({
    id: edge,
    a: [{ panel: "front", edge, from: 0, to: 1 }],
    b: [{ panel: "back", edge, from: 1, to: 0 }],
  })),
};

function cut(declaration: Declaration): IAutoMovieGarmentCut {
  const result = cutGarment(declaration);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function refuse(declaration: Declaration, axis: string): void {
  const result = cutGarment(declaration);
  assert.ok(!result.success);
  assert.deepEqual([...new Set(result.errors.map((one) => one.axis))], [axis]);
}

function measure(points: readonly IAutoMovieVector2[]): number {
  return points.slice(1).reduce((sum, p, i) =>
    sum + Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y), 0);
}

describe("cutGarment", () => {
  it("cuts a rectangle with its own allowance on each side", () => {
    const { outlines, topology } = cut({ ...tube, density: null });
    assert.equal(topology, null);
    for (const { grossArea, cutArea } of outlines) {
      assert.ok(nclose(grossArea, 0.12, 1e-15));
      // 0.3 and both seams, by 0.4 and the hem.
      assert.ok(nclose(cutArea, 0.32 * 0.42, 1e-15));
    }
  });

  it("mirrors a piece with its marks and the point it hangs from", () => {
    const { pattern, placements } = cut({ ...tube, density: null });
    const [front, back] = pattern.panels;
    assert.deepEqual(back!.edges.map(({ id }) => id), ["left", "waist", "right", "hem"]);
    assert.deepEqual(back!.edges[2]!.points, [{ x: -0.3, y: 0.4 }, { x: -0.3, y: 0 }]);
    assert.deepEqual(front!.edges[1]!.notches, [{ id: "front.hip", at: 0.25 }]);
    assert.deepEqual(back!.edges[2]!.notches, [{ id: "back.hip", at: 0.75 }]);
    assert.deepEqual(placements.back!.pivot, { x: -0.1, y: 0.4 });
    assert.deepEqual(placements.back!.turn, { y: 180, z: 0 });
  });

  it("sews a mirrored pair and weighs all its cloth", () => {
    const { topology } = cut({ ...sewn, passages: [{ opening: "hem", girth: 0.57 }] });
    assert.ok(nclose(topology!.masses.reduce((a, b) => a + b), 0.048, 1e-15));
    assert.deepEqual(topology!.rims.map(({ names }) => names[0]).sort(), ["hem", "waist"]);
    // Twelve sides of 0.05 m stand at cos(pi / 12) of the radius.
    refuse({ ...sewn, passages: [{ opening: "hem", girth: 0.58 }] }, "passages[hem]");
  });

  it("solves a curve for the length of its run", () => {
    const declaration = (equals: number): Declaration => ({
      name: "fork",
      density: null,
      seams: [],
      unknowns: [{ id: "reach", from: 0.1, below: equals }],
      solve: [{
        unknowns: ["reach"],
        lengths: [{ runs: ["rise", "curve"].map((run) => ({ piece: "quarter", run })), equals }],
      }],
      pieces: [{
        id: "quarter",
        grain: { x: 0, y: 1 },
        runs: [
          { id: "rise", from: { x: 0, y: 0.3 }, allowance: 0 },
          {
            id: "curve",
            from: { x: 0, y: 0.15 },
            bend: { x: 0, y: 0 },
            segments: 12,
            allowance: 0,
          },
          { id: "leg", from: { x: { at: 0, plus: { reach: -1 } }, y: 0 }, allowance: 0 },
          { id: "side", from: { x: 0.2, y: 0 }, allowance: 0 },
          { id: "top", from: { x: 0.2, y: 0.3 }, allowance: 0 },
        ],
      }],
    });
    let reach: number = 0;
    for (const equals of [0.33, 0.35, 0.4]) {
      const { pattern, solution } = cut(declaration(equals));
      const [rise, curve] = pattern.panels[0]!.edges;
      assert.ok(nclose(measure(rise!.points) + measure(curve!.points), equals, 1e-14));
      assert.equal(curve!.points.at(-1)!.x, -solution.reach!);
      assert.ok(solution.reach! > reach);
      reach = solution.reach!;
    }
    // The rise and the drop alone are longer.
    refuse(declaration(0.25), "lengths[quarter.rise + quarter.curve]");
    // A figure's name states the same start, length, ease and bound.
    const stated: Declaration = declaration(0.35);
    const runs = stated.solve![0]!.lengths[0]!.runs;
    const named = (equals: Declaration.ILength["equals"], below: Declaration.Amount): Declaration => ({
      ...stated,
      figures: [{ id: "goal", value: 0.35 }, { id: "ease", value: 0.05 }, { id: "start", value: 0.1 }],
      unknowns: [{ id: "reach", from: "start", below }],
      solve: [{ unknowns: ["reach"], lengths: [{ runs, equals }] }],
    });
    const fitted: number = cut(stated).solution.reach!;
    assert.equal(cut(named("goal", "goal")).solution.reach, fitted);
    const side = { runs: [{ piece: "quarter", run: "side" }], plus: "ease" };
    assert.ok(nclose(cut(named(side, 1)).solution.reach!, fitted, 1e-12));
    // The curve reaches farther than the ease.
    refuse(named("goal", "ease"), "reach");
    refuse(named("goal", "none"), "unknowns[reach]");
    refuse(named("none", 1), "solve[0]");
  });

  it("finds each point from the ones before it", () => {
    const { pattern } = cut({
      ...tube,
      density: null,
      pieces: [{
        id: "a",
        grain: { x: 0, y: 1 },
        points: [
          { type: "point", id: "origin", x: 0, y: 0 },
          { type: "shift", id: "right", from: "origin", degrees: 0, length: 0.3 },
          { type: "rotate", id: "up", point: "right", about: "origin", degrees: 90 },
          { type: "toward", id: "half", from: "right", to: "up", fraction: 0.5 },
          { type: "toward", id: "short", from: "up", to: "origin", length: 0.1 },
          { type: "meet", id: "corner", a: ["short", { x: 1, y: 0.2 }], b: ["right", { x: 0.3, y: 1 }] },
          {
            type: "point",
            id: "low",
            x: { at: 0, of: [{ measure: "x", from: "corner", to: "half", times: -1 }] },
            y: { at: 0.01, of: [
              { measure: "y", from: "origin", to: "half", times: -1 },
              { measure: "distance", from: "origin", to: "up", times: 0.5 },
            ] },
          },
        ],
        runs: ["origin", "low", "right", "corner", "half", "short"].map((from) =>
          ({ id: from, from, allowance: 0 })),
      }],
    });
    const expected = [[0, 0], [0.15, 0.01], [0.3, 0], [0.3, 0.2], [0.15, 0.15], [0, 0.2]];
    for (const [i, [x, y]] of expected.entries()) {
      const { points: [point] } = pattern.panels[0]!.edges[i]!;
      assert.ok(nclose(point!.x, x!, 1e-15) && nclose(point!.y, y!, 1e-15), `${i}`);
    }
  });

  it("keeps a point on its side of a level and refuses levels that cross", () => {
    const declaration = (top: number): Declaration => ({
      ...tube,
      density: null,
      pieces: [{
        id: "a",
        grain: { x: 0, y: 1 },
        points: [
          { type: "clamp", id: "held", point: { x: 0.3, y: 0.5 }, axis: "y", maximum: 0.2 },
          { type: "clamp", id: "free", point: { x: 0.1, y: 0.15 }, axis: "y", minimum: 0.1, maximum: top },
        ],
        runs: [{ x: 0, y: 0 }, { x: 0.3, y: 0 }, "held", "free"].map((from, i) =>
          ({ id: `${i}`, from, allowance: 0 })),
      }],
    });
    const { pattern } = cut(declaration(0.2));
    const starts = pattern.panels[0]!.edges.map(({ points: [p] }) => [p!.x, p!.y]);
    assert.deepEqual(starts.slice(2), [[0.3, 0.2], [0.1, 0.15]]);
    refuse(declaration(0.05), "pieces[a].points[free]");
  });

  it("bends a curve to the directions stated at its ends", () => {
    const from = { x: 0.2, y: 0 };
    const to = { x: 0, y: 0.2 };
    const near = (p: IAutoMovieVector2, x: number, y: number): void =>
      assert.ok(nclose(p.x, x, 2e-6) && nclose(p.y, y, 2e-6), JSON.stringify(p));
    // Up at the start and left at the end meet in the corner of the square.
    near(fitGarmentTangents(from, to, 90, 180, [0.5, 0]), 0.2, 0.2);
    // Travel along the chord leaves the guess where it lies.
    near(fitGarmentTangents(from, to, 135, null, [0.25, 0]), 0.15, 0.05);
    // One direction keeps the control point on its line, to the guess's side.
    const up = fitGarmentTangents(from, to, 90, null, [0.5, 0]);
    assert.ok(nclose(up.x, 0.2, 2e-6) && up.y > 0);
    const left = fitGarmentTangents(from, to, null, 180, [0.5, 0]);
    assert.ok(nclose(left.y, 0.2, 2e-6) && left.x > 0);
    assert.ok(nclose(up.y, left.x, 1e-12));
  });

  it("finds points on a curve by a share of its length, by a length and by its height, and turns by an angle", () => {
    // Handles of 0.5523 of the radius draw a quarter circle within 0.03 %.
    const near: number = 0.2 * 0.5522847498;
    const arc = {
      from: { x: 0.2, y: 0 }, bend: [{ x: 0.2, y: near }, { x: near, y: 0.2 }], to: { x: 0, y: 0.2 },
    } as const;
    const { pattern } = cut({
      ...tube,
      density: null,
      pieces: [{
        id: "a",
        grain: { x: 0, y: 1 },
        points: [
          // A third of the quarter circle's length, 0.1 pi, walked as a length.
          { type: "along", id: "third", curve: arc, length: 0.1 * Math.PI / 3 },
          { type: "along", id: "end", curve: arc, fraction: 1 },
          { type: "cross", id: "level", curve: arc, y: 0.1 * Math.SQRT2 },
          // As far from the centre as the chord is slanted, 45 degrees past "up".
          {
            type: "shift", id: "back", from: { x: 0, y: 0 }, length: 0.2,
            degrees: { at: 0, of: [{ measure: "angle", from: arc.from, to: arc.to, times: 1 }] },
          },
        ],
        runs: [
          { id: "base", from: { x: 0, y: 0 }, allowance: 0 },
          { id: "low", from: arc.from, along: arc, segments: 4, allowance: 0 },
          { id: "middle", from: "third", along: arc, segments: 4, allowance: 0 },
          { id: "high", from: "level", along: arc, segments: 4, allowance: 0 },
          { id: "top", from: "end", allowance: 0 },
          { id: "side", from: "back", allowance: 0 },
        ],
      }],
    });
    const starts = pattern.panels[0]!.edges.map(({ points }) => points[0]!);
    const angles = starts.slice(1).map(({ x, y }) => Math.atan2(y, x) * 180 / Math.PI);
    for (const [i, angle] of [0, 30, 45, 90, 135].entries())
      assert.ok(nclose(angles[i]!, angle, 0.02), `${angles[i]}`);
    assert.ok(starts.slice(1).every(({ x, y }) => nclose(Math.hypot(x, y), 0.2, 1e-4)));
  });

  it("shares one curve between two pieces cut where it crosses a line", () => {
    const curve = { from: { x: 0, y: 0.2 }, bend: [{ x: 0.1, y: 0.2 }, { x: 0.3, y: 0.3 }], to: { x: 0.3, y: 0.4 } } as const;
    const declaration = (x: number): Declaration => ({
      name: "neck",
      density: null,
      seams: [],
      pieces: (["facing", "front"] as const).map((id): Declaration.IPiece => ({
        id,
        grain: { x: 0, y: 1 },
        points: [{ type: "cross", id: "join", curve, x }],
        runs: id === "facing"
          ? [
              { id: "hem", from: { x: 0, y: 0 }, allowance: 0 },
              { id: "join", from: { x, y: 0 }, allowance: 0 },
              { id: "neck", from: "join", along: curve, segments: 3, allowance: 0 },
              { id: "front", from: curve.from, allowance: 0 },
            ]
          : [
              { id: "hem", from: { x, y: 0 }, allowance: 0 },
              { id: "side", from: { x: 0.3, y: 0 }, allowance: 0 },
              { id: "neck", from: curve.to, along: curve, segments: 5, allowance: 0 },
              { id: "join", from: "join", allowance: 0 },
            ],
      })),
    });
    const { pattern } = cut(declaration(0.1));
    const [facing, front] = pattern.panels.map(({ edges }) => edges[2]!.points);
    assert.deepEqual(facing![0], front!.at(-1));
    assert.ok(nclose(facing![0]!.x, 0.1, 1e-15));
    // Every sample solves the cubic's own equation at the parameter of its x.
    const height = (x: number): number => {
      let [low, high] = [0, 1];
      for (let i: number = 0; i < 60; ++i) {
        const t: number = (low + high) / 2;
        if (0.3 * t * (1 - t) ** 2 + 0.9 * t * t * (1 - t) + 0.3 * t ** 3 < x) low = t;
        else high = t;
      }
      return 0.2 * (1 - low) ** 3 + 0.6 * low * (1 - low) ** 2 + 0.9 * low * low * (1 - low) + 0.4 * low ** 3;
    };
    for (const { x, y } of [...facing!, ...front!.slice(1)])
      assert.ok(nclose(y, height(x), 1e-14));
    const missed = cutGarment(declaration(0.35));
    assert.ok(!missed.success);
    assert.deepEqual(missed.errors.map(({ axis }) => axis),
      ["pieces[facing].points[join]", "pieces[front].points[join]"]);
  });

  it("bends a run by two control points", () => {
    // Controls one third of the way up from each end hold the middle at 3/4 of them.
    const { pattern } = cut({
      ...tube,
      density: null,
      pieces: [{
        ...tube.pieces[0]!,
        runs: tube.pieces[0]!.runs.map((run) => run.id === "waist"
          ? { ...run, bend: [{ x: 0.2, y: 0.36 }, { x: 0.1, y: 0.36 }], segments: 4 }
          : run),
      }],
    });
    const waist = pattern.panels[0]!.edges[2]!.points;
    for (const [i, x] of [0.3, 0.225, 0.15, 0.075, 0].entries())
      assert.ok(nclose(waist[i]!.x, x, 1e-15));
    assert.ok(nclose(waist[2]!.y, 0.37, 1e-15));
    // Within the cubic's end tangents, both quarters stand at 9/16 of the controls.
    assert.ok(nclose(waist[1]!.y, 0.3775, 1e-15) && nclose(waist[3]!.y, 0.3775, 1e-15));
  });

  it("fits one cap to the armholes of two pieces and marks it as they are", () => {
    const halves = ["front", "back"] as const;
    const span = (panel: string, edge: string, from: 0 | 1) => ({ panel, edge, from, to: 1 - from });
    const { pattern, topology, solution } = cut({
      name: "sleeve",
      density: 0.2,
      spacing: 0.05,
      unknowns: [{ id: "rise", from: 0.2, below: 0.5 }],
      solve: [{
        unknowns: ["rise"],
        lengths: [{
          runs: [{ piece: "sleeve", run: "cap" }],
          equals: { runs: halves.map((piece) => ({ piece, run: "armhole" })) },
        }],
      }],
      pieces: [
        ...halves.map((id): Declaration.IPiece => ({
          id,
          grain: { x: 0, y: 1 },
          mirror: id === "back",
          runs: [
            { id: "hem", from: { x: 0, y: 0 }, allowance: 0, opening: "body" },
            { id: "side", from: { x: 0.25, y: 0 }, allowance: 0 },
            {
              id: "armhole",
              from: { x: 0.25, y: 0.3 },
              bend: { x: 0.18, y: 0.4 },
              segments: 8,
              allowance: 0,
              notches: id === "front" ? [{ id: "pitch", at: 0.5 }] : [],
            },
            { id: "shoulder", from: { x: 0.2, y: 0.5 }, allowance: 0 },
            { id: "neck", from: { x: 0.1, y: 0.5 }, allowance: 0, opening: "body" },
            { id: "centre", from: { x: 0, y: 0.45 }, allowance: 0, opening: "body" },
          ],
        })),
        {
          id: "sleeve",
          grain: { x: 0, y: 1 },
          runs: [
            { id: "wrist", from: { x: -0.1, y: 0 }, allowance: 0, opening: "wrist" },
            { id: "left", from: { x: 0.1, y: 0 }, allowance: 0 },
            {
              id: "cap",
              from: { x: 0.15, y: 0.3 },
              bend: [
                { x: 0.06, y: { at: 0.3, plus: { rise: 1 } } },
                { x: -0.06, y: { at: 0.3, plus: { rise: 1 } } },
              ],
              segments: 20,
              allowance: 0,
            },
            { id: "right", from: { x: -0.15, y: 0.3 }, allowance: 0 },
          ],
        },
      ],
      seams: [
        ...["side", "shoulder"].map((id) => ({
          id, a: [span("front", id, 0)], b: [span("back", id, 1)],
        })),
        { id: "under", a: [span("sleeve", "left", 0)], b: [span("sleeve", "right", 1)] },
        {
          id: "armhole",
          a: halves.map((panel) => span(panel, "armhole", 0)),
          b: [span("sleeve", "cap", 1)],
          mark: true,
        },
      ],
    });
    const [front, , sleeve] = pattern.panels;
    const cap = sleeve!.edges[2]!;
    assert.ok(solution.rise! > 0 && solution.rise! < 0.5);
    assert.ok(nclose(measure(cap.points), 2 * measure(front!.edges[2]!.points), 1e-14));
    // Half of one armhole is a quarter of the cap, from its other end.
    assert.equal(cap.notches![0]!.id, "pitch");
    assert.ok(nclose(cap.notches![0]!.at, 0.75, 1e-14));
    assert.equal(topology!.rims.length, 2);
  });

  it("closes the nearest of two lengths before the other one", () => {
    const declaration = (left: number): Declaration => ({
      name: "leg",
      density: null,
      seams: [],
      unknowns: [
        { id: "raise", above: -1, below: 1 },
        { id: "turn", above: -1, below: 1 },
      ],
      solve: [
        {
          unknowns: ["raise"],
          first: true,
          lengths: [
            { runs: [{ piece: "a", run: "left" }], equals: left },
            { runs: [{ piece: "a", run: "right" }], equals: 1.2 },
          ],
        },
        { unknowns: ["turn"], lengths: [{ runs: [{ piece: "a", run: "left" }], equals: left }] },
      ],
      pieces: [{
        id: "a",
        grain: { x: 0, y: 1 },
        runs: [
          { id: "bottom", from: { x: 0, y: 0 }, allowance: 0 },
          { id: "right", from: { x: 1, y: 0 }, allowance: 0 },
          { id: "top", from: { x: 1, y: { at: 1.1, plus: { raise: 1 } } }, allowance: 0 },
          { id: "left", from: { x: 0, y: { at: 0.8, plus: { raise: 1, turn: 1 } } }, allowance: 0 },
        ],
      }],
    });
    const short = cut(declaration(1)).solution;
    assert.ok(nclose(short.raise!, 0.1, 1e-14) && nclose(short.turn!, 0.1, 1e-14));
    // One too long and one too short leave the raise alone.
    const mixed = cut(declaration(0.7)).solution;
    assert.equal(mixed.raise, 0);
    assert.ok(nclose(mixed.turn!, -0.1, 1e-14));
  });

  it("stands a dart square to a curved run and measures the width it leaves", () => {
    const declaration = (least: number): Declaration => ({
      ...sewn,
      pieces: sewn.pieces.map((piece) => ({
        ...piece,
        runs: piece.runs.map((run) => run.id === "waist"
          ? { ...run, bend: { x: 0.15, y: 0.36 }, segments: 12 }
          : run),
        darts: (["start", "end"] as const).map((from) =>
          ({ run: "waist", at: 0.1, from, intake: 0.03, depth: 0.1 })),
      })),
      limits: [{
        path: "hip",
        value: { across: ["front", "back"].map((piece) => ({ piece, point: { x: 0, y: 0.25 } })) },
        minimum: least,
        reason: "the body passes",
      }],
    });
    const { pattern } = cut(declaration(0.6));
    const [a, b] = pattern.panels[0]!.darts!;
    assert.ok(nclose(a!.apex.x + b!.apex.x, 0.3, 1e-14) && nclose(a!.apex.y, b!.apex.y, 1e-14));
    // The waist dips toward its middle, so both darts lean out to their sides.
    assert.ok(a!.apex.x > 0.2 && a!.apex.y < 0.3);
    refuse(declaration(0.61), "hip");
    // A figure's name states the bound of a width as well.
    const named = (least: number, minimum: string): Declaration => ({
      ...declaration(0),
      figures: [{ id: "least", value: least }],
      limits: declaration(0).limits!.map((limit) => ({ ...limit, minimum })),
    });
    cut(named(0.6, "least"));
    refuse(named(0.61, "least"), "hip");
    refuse(named(0.6, "none"), "hip");
  });

  it("folds a dart over the whole of a run that is as long as its intake", () => {
    // 0.12 - 0.08 is a little less than 0.04 in binary arithmetic.
    const { pattern } = cut({
      ...sewn,
      pieces: sewn.pieces.map((piece) => ({
        ...piece,
        runs: piece.runs.flatMap((run) => run.id === "waist"
          ? [run, ...[["mouth", 0.12], ["waist.in", 0.08]].map(([id, x]) =>
            ({ ...run, id: id as string, from: { x: x as number, y: 0.4 } }))]
          : [run]),
        darts: [{ run: "mouth", at: 0.02, intake: 0.04, depth: 0.1 }],
      })),
    });
    const dart = pattern.panels[0]!.darts![0]!;
    assert.deepEqual([dart.from, dart.to], [0, 1]);
    assert.ok(nclose(dart.apex.x, 0.1, 1e-15) && nclose(dart.apex.y, 0.3, 1e-15));
  });

  it("takes darts of equal legs out of the cloth of a level run", () => {
    const declaration = (axis: number, depth: number): Declaration => ({
      ...sewn,
      pieces: sewn.pieces.map((piece) => ({
        ...piece,
        darts: [{ run: "waist", at: 0.3 - axis, intake: 0.04, depth }],
      })),
      limits: [{
        path: "waist",
        // Halfway down, the dart takes half its width from each piece.
        value: { across: ["front", "back"].map((piece) =>
          ({ piece, point: { x: 0, y: 0.4 - depth / 2 } })) },
        minimum: 0.56 - 1e-14,
        maximum: 0.56 + 1e-14,
        reason: "a dart narrows its piece",
      }],
    });
    const { pattern, topology } = cut(declaration(0.1, 0.12));
    const [front, back] = pattern.panels.map(({ darts }) => darts![0]!);
    assert.ok(nclose(front!.apex.x, 0.1) && nclose(front!.apex.y, 0.28));
    assert.ok(nclose(back!.apex.x, -0.1) && nclose(back!.apex.y, 0.28));
    assert.ok(nclose(front!.to - front!.from, 0.04 / 0.3));
    // Both wedges of 0.04 by 0.12 m are cut out of the worn cloth.
    assert.ok(nclose(topology!.masses.reduce((a, b) => a + b), 0.048 - 0.2 * 0.0048, 1e-15));
    const misplaced = cutGarment(declaration(0.29, 0.12));
    assert.ok(!misplaced.success);
    assert.deepEqual(misplaced.errors.map(({ axis }) => axis),
      ["pieces[front].darts", "pieces[back].darts", "waist"]);
  });

  it("names every figure outside its range and every absent reference", () => {
    const result = cutGarment({
      ...sewn,
      seams: [],
      passages: [{ opening: "cuff", girth: 0.2 }],
      limits: [
        { path: "length", value: NaN, above: 0, reason: "a measure is positive" },
        { path: "ease", value: 0, minimum: 0, reason: "no tighter than the body" },
        { path: "drop", value: 0.4, above: 0, below: 0.4, reason: "the hip lies above the hem" },
      ],
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ axis }) => axis), ["passages", "length", "drop"]);
    assert.deepEqual(result.errors[2]!.feasible, {
      kind: "range", minimum: 0, maximum: 0.4, unit: "", open: "both",
    });
    // A stated count the drawing reads is named by its own range alone.
    const steps = (segments: number): Declaration => ({
      ...sewn,
      pieces: sewn.pieces.map((piece) => ({
        ...piece,
        runs: piece.runs.map((run) => run.id === "waist" ? { ...run, bend: { x: 0, y: 0.45 }, segments } : run),
      })),
      limits: [{ path: "segments", value: segments, minimum: 1, reason: "a curve has steps" }],
    });
    cut(steps(8));
    refuse(steps(NaN), "segments");
    // A stated input's own range names it before the figures computed from it.
    refuse({
      ...sewn,
      figures: [{ id: "half", value: { product: [NaN, 0.5] } }],
      limits: [{ path: "length", value: NaN, above: 0, reason: "a measure is positive" }],
    }, "length");
  });

  it("computes each figure from the ones before it and reads it by name", () => {
    const figures: readonly Declaration.IFigure[] = [
      { id: "girth", value: { sum: [1, 0.2] } },
      { id: "width", value: { least: [{ product: ["girth", 0.25] }, 0.5] } },
      { id: "height", value: { most: [{ product: [{ tan: 45 }, 0.4] }, 0.1] } },
      // The earlier of the two least runs gives its level.
      { id: "level", value: { leastBy: [[0.3, 1], [0.1, 2], [0.1, 3]].map(([by, value]) => ({ by: by!, value: value! })) } },
    ];
    const at = (x: Declaration.Coordinate, y: Declaration.Coordinate): Declaration.IPoint => ({ x, y });
    const width: Declaration.Coordinate = { at: 0, plus: { width: 1 } };
    const height: Declaration.Coordinate = { at: 0, plus: { height: 1 } };
    const drawn: Declaration = {
      ...tube,
      density: null,
      figures,
      pieces: tube.pieces.map((piece) => ({
        ...piece,
        placement: {
          ...piece.placement!,
          pivot: at({ at: 0, plus: { width: 1 / 3 } }, height),
          translation: { ...piece.placement!.translation, x: { at: 0.01, plus: { width: 1 } } },
          turn: { ...piece.placement!.turn, z: { at: 0, plus: { height: 100 } } },
        },
        runs: [
          { ...piece.runs[0]!, from: at(0, 0) },
          { ...piece.runs[1]!, from: at(width, 0) },
          { ...piece.runs[2]!, from: at(width, height) },
          { ...piece.runs[3]!, from: at(0, height) },
        ],
      })),
    };
    const { solution, outlines, placements } = cut(drawn);
    assert.ok(nclose(solution.width!, 0.3, 1e-15));
    for (const { translation, turn } of Object.values(placements))
      assert.ok(nclose(translation.x, 0.31, 1e-15) && nclose(turn.z, 40, 1e-13));
    // A range on figures alone refuses before the unknowns are solved.
    refuse({
      ...drawn,
      unknowns: [{ id: "spare", below: 1 }],
      solve: [{ unknowns: ["spare"], lengths: [{ runs: [{ piece: "front", run: "hem" }], equals: 5 }] }],
      limits: [{ path: "width", value: { at: 0, plus: { width: 1 } }, maximum: 0.2, reason: "a narrow tube" }],
    }, "width");
    assert.ok(nclose(solution.height!, 0.4, 1e-15));
    assert.equal(solution.level, 2);
    for (const { grossArea } of outlines) assert.ok(nclose(grossArea, 0.12, 1e-15));
    refuse({ ...drawn, figures: [{ id: "early", value: "late" }, ...figures] }, "figures[early]");
    refuse({ ...drawn, figures: [...figures, { id: "none", value: { least: [] } }] }, "figures[none]");
    refuse({ ...drawn, figures: [...figures, { id: "none", value: { leastBy: [] } }] }, "figures[none]");
    // A failed figure is named once, by the family's range that reads it where there is one.
    const failed: Declaration = {
      ...drawn,
      figures: [
        { id: "drop", value: { sum: [NaN, 1] } },
        { id: "half", value: { product: ["drop", 0.5] } },
        ...figures,
      ],
    };
    refuse(failed, "figures[drop]");
    refuse({
      ...failed,
      limits: [{ path: "hipDrop", value: { at: 0, plus: { drop: 1 } }, above: 0, reason: "the hip lies below the waist" }],
    }, "hipDrop");
    refuse({
      ...drawn,
      unknowns: [{ id: "width", below: 1 }],
      solve: [{ unknowns: ["width"], lengths: [{ runs: [{ piece: "front", run: "hem" }], equals: 0.3 }] }],
    }, "figures");
  });

  it("draws each element only while its figure's condition holds", () => {
    const darted: Declaration.IPresence = { figure: "intake", positive: true };
    const plain: Declaration.IPresence = { figure: "intake", positive: false };
    const declaration = (intake: number): Declaration => ({
      ...sewn,
      figures: [{ id: "intake", value: intake }],
      pieces: sewn.pieces.map((piece) => ({
        ...piece,
        points: [
          { type: "point", id: "corner", x: 0.3, y: 0.4, when: darted },
          { type: "point", id: "corner", x: 0.3, y: 0.4, when: plain },
        ],
        runs: piece.runs.flatMap((run) => run.id === "waist"
          ? [
              { ...run, from: "corner", when: darted },
              ...[["mouth", 0.12], ["waist.in", 0.08]].map(([id, x]) =>
                ({ ...run, id: id as string, from: { x: x as number, y: 0.4 }, when: darted })),
              { ...run, from: "corner", when: plain },
            ]
          : [run]),
        darts: [{ run: "mouth", at: { at: 0, plus: { intake: 0.5 } }, intake: { at: 0, plus: { intake: 1 } }, depth: 0.1, when: darted }],
      })),
    });
    const folded = cut(declaration(0.04)).pattern.panels[0]!;
    assert.deepEqual(folded.edges.map(({ id }) => id), ["hem", "right", "waist", "mouth", "waist.in", "left"]);
    assert.equal(folded.darts!.length, 1);
    const whole = cut(declaration(0)).pattern.panels[0]!;
    assert.deepEqual(whole.edges.map(({ id }) => id), ["hem", "right", "waist", "left"]);
    assert.equal(whole.darts?.length ?? 0, 0);
    // A limit on the dart is checked only while there is one.
    const limited = (when?: Declaration.IPresence): Declaration => ({
      ...declaration(0),
      limits: [{
        path: "intake",
        ...(when ? { when } : {}),
        value: { at: 0, plus: { intake: 1 } },
        above: 0,
        reason: "a dart takes some cloth",
      }],
    });
    cut(limited(darted));
    refuse(limited(), "intake");
    // A seam sews the spans whose runs are drawn, and none without its runs.
    const mouths = (b: Declaration.IPresence | undefined): Declaration => ({
      ...declaration(0),
      seams: [...sewn.seams, {
        id: "mouth",
        a: [{ panel: "front", edge: "mouth", from: 0, to: 1, when: darted }],
        b: [{ panel: "back", edge: b ? "mouth" : "waist", from: 1, to: 0, ...(b ? { when: b } : {}) }],
      }],
    });
    assert.deepEqual(cut(mouths(darted)).seams.map(({ id }) => id), sewn.seams.map(({ id }) => id));
    refuse(mouths(undefined), "seams[mouth]");
    const absent = declaration(0.04);
    refuse({
      ...absent,
      pieces: absent.pieces.map((piece) => piece.id !== "front" ? piece : {
        ...piece,
        runs: piece.runs.map((run) => run.id === "hem" ? { ...run, when: { figure: "none", positive: true } } : run),
      }),
    }, "pieces[front].runs");
  });

  it("refuses a crossing loop, a pinched cut line and a misplaced button", () => {
    const shape = (points: readonly (readonly [number, number])[], allowance: number): Declaration => ({
      name: "shape",
      density: null,
      seams: [],
      pieces: [{
        id: "a",
        grain: { x: 0, y: 1 },
        runs: points.map(([x, y], i) => ({ id: `${i}`, from: { x, y }, allowance })),
      }],
    });
    refuse(shape([[0, 0], [1, 1], [1, 0], [0, 1]], 0), "pieces[a].runs");
    const slot = [[0, 0], [1, 0], [1, 1], [0.55, 1], [0.55, 0.5], [0.45, 0.5], [0.45, 1], [0, 1]] as const;
    refuse(shape(slot, 0.06), "pieces[a].runs");
    cut(shape(slot, 0.04));
    const site = (x: number) => ({ panel: "a", point: { x, y: 0 } });
    refuse({
      ...shape([[0, 0], [1, 0], [0, 1]], 0),
      closures: [{ id: "top", left: site(0), right: site(0.5) }],
    }, "closures[top]");
  });
});
