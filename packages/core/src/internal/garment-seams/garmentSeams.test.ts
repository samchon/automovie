import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSpan,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieCoreGarmentSeams } from "../../garment/AutoMovieCoreGarmentSeams";

it("follows shortest stitched paths without shortcutting folds or disconnected panels", () => {
  const links = [
    { a: 0, b: 1, rest: 1, bend: false }, { a: 1, b: 2, rest: 2, bend: false },
    { a: 2, b: 0, rest: 0.5, bend: true }, { a: 2, b: 3, rest: 4, bend: false },
  ];
  const held = (i: number): boolean => i === 0 || i === 3;
  const paths = AutoMovieCoreGarmentSeams.tethers(5, links, held);
  assert.deepEqual([...paths.root], [0, 0, 0, 3, -1]);
  assert.deepEqual([...paths.distance], [0, 1, 3, 0, Infinity]);
  assert.throws(() => AutoMovieCoreGarmentSeams.tethers(5, [{ ...links[0]!, rest: 0 }], held), RangeError);
});

function point(x: number, y: number): IAutoMovieVector2 {
  return { x, y };
}

function edge(id: string, points: IAutoMovieVector2[], opening?: string): IAutoMovieGarmentEdge {
  return { id, points, allowance: 0, ...(opening ? { opening } : {}) };
}

function pattern(n: number, crossed: boolean = false): IAutoMovieGarmentPattern {
  const a: IAutoMovieVector2 = point(0, 0);
  const b: IAutoMovieVector2 = point(1, 0);
  const c: IAutoMovieVector2 = point(1, 1);
  const d: IAutoMovieVector2 = point(0, 1);
  function half(start: number, end: number): IAutoMovieVector2[] {
    return Array.from({ length: n + 1 }, (_, i: number): IAutoMovieVector2 => {
      const y: number = start + (end - start) * i / n;
      return point(Math.min(y, 1 - y) / 2, y);
    });
  }
  return { panels: [
    { id: "front", grain: point(0, 1), edges: [
      edge("hem", [a, b], "hem"),
      { ...edge("curve", [b, point(1.25, 0.5), c]),
        notches: [{ id: "balance", at: 0.25 }, { id: "hip", at: 0.5 }] },
      edge("top", [c, d], "waist"),
      edge("side", [d, a]),
    ], darts: [{ edge: "top", from: 0.4, to: 0.6, apex: point(0.5, 0.7) }] },
    { id: "back", grain: point(0, 1), edges: [
      edge("hem", [a, b], "hem"), edge("side", [b, c]),
      edge("top", [c, d], "waist"),
      edge("upper", half(1, 0.5)),
      { ...edge("lower", half(0.5, 0)),
        notches: [{ id: crossed ? "hip" : "balance", at: 0.5 },
          { id: crossed ? "balance" : "hip", at: 0 }] },
    ] },
  ] };
}

function span(panel: string, edge: string, from: number, to: number): IAutoMovieGarmentSpan {
  return { panel, edge, from, to };
}

const curve: IAutoMovieGarmentSeam = {
  id: "curve", a: [span("front", "curve", 0, 1)],
  b: [span("back", "lower", 1, 0), span("back", "upper", 1, 0)],
};
const side: IAutoMovieGarmentSeam = {
  id: "side", a: [span("front", "side", 0, 1)], b: [span("back", "side", 1, 0)],
};

function compile(input: IAutoMovieGarmentPattern, seams: IAutoMovieGarmentSeam[]): IAutoMovieGarmentTopology {
  const result = AutoMovieCoreGarmentSeams.compile(input, seams, 0.25);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

describe("garmentSeams", () => {
  it("joins independent chord approximations of a quadratic at a shared hip", () => {
    // Integral of y(1-y) by n equal trapezoids is (1 - 1/n²)/6.
    // The two opposite bulges have the same continuous area, while their
    // discrete areas and lengths differ until refinement.
    function arc(offset: number, n: number): IAutoMovieVector2[] {
      return Array.from({ length: n + 1 }, (_, i: number): IAutoMovieVector2 => {
        const y: number = i / n;
        return point(offset + y * (1 - y), y);
      });
    }
    function length(points: IAutoMovieVector2[]): number {
      let total: number = 0;
      for (let i: number = 1; i < points.length; ++i)
        total += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
      return total;
    }
    for (const n of [4, 8, 16]) {
      const front: IAutoMovieVector2[] = arc(1, 2 * n);
      const back: IAutoMovieVector2[] = arc(0, n).reverse();
      const input: IAutoMovieGarmentPattern = {
        panels: pattern(1).panels.map((panel) => ({
          ...panel, edges: panel.edges.map((e): IAutoMovieGarmentEdge => {
            if (e.id === "curve") return { ...e, points: front, notches: [{ id: "hip", at: 0.5 }] };
            if (e.id === "upper") return { ...e, points: back.slice(0, n / 2 + 1) };
            if (e.id === "lower") return { ...e, points: back.slice(n / 2), notches: [{ id: "hip", at: 0 }] };
            return e;
          }),
        })),
      };
      assert.ok(!AutoMovieCoreGarmentSeams.compile(input, [curve, side]).success);
      const mesh = compile(input, [{ ...curve, ease: length(front) - length(back) }, side]);
      const seam = mesh.seams[0]!;
      const hip: number = seam.notches.indexOf("hip");
      assert.ok(nclose(mesh.flat[seam.a[hip]!]!.x, 1.25, 1e-14));
      assert.ok(nclose(mesh.flat[seam.b[hip]!]!.x, 0.25, 1e-14));
      assert.ok(nclose(mesh.masses.reduce((a, b) => a + b),
        // The front's dart cuts out 0.2 × 0.3 / 2.
        (1.97 + 1 / (8 * n * n)) / 4, 1e-13));
      assert.deepEqual(seam.a.map((j) => mesh.particles[j]), seam.b.map((j) => mesh.particles[j]));
    }
  });

  it("keeps the original sampled hem and a notch coincident to roundoff with a polyline corner", () => {
    const input = pattern(2);
    const back = input.panels[1]!;
    const adjusted: IAutoMovieGarmentPanel = { ...back, edges: back.edges.map((e) => {
      if (e.id === "hem") return { ...e, points: [point(0, 0), point(0.5, 0), point(1, 0)] };
      if (e.id === "lower") return { ...e, notches: [
        { id: "balance", at: 0.5 + Number.EPSILON }, { id: "hip", at: 0 },
      ] };
      return e;
    }) };
    const mesh = compile({ panels: [input.panels[0]!, adjusted] }, [curve, side]);
    const hem = mesh.rims.find((r) => r.names[0] === "hem")!;
    assert.equal(hem.particles.length, 5);
    assert.equal(mesh.seams[0]!.notches.filter((name) => name === "balance").length, 1);
  });

  it("closes a single chart into a tube while preserving both free rims", () => {
    const a = point(0, 0);
    const b = point(1, 0);
    const c = point(1, 1);
    const d = point(0, 1);
    const tube: IAutoMovieGarmentPattern = { panels: [{
      id: "tube", grain: point(0, 1), edges: [
        edge("hem", [a, b], "hem"), edge("right", [b, c]),
        edge("top", [c, d], "top"), edge("left", [d, a]),
      ],
    }] };
    const mesh = compile(tube, [{ id: "close",
      a: [span("tube", "right", 0, 1)], b: [span("tube", "left", 1, 0)],
    }]);
    assert.equal(mesh.rims.length, 2);
    assert.ok(mesh.rims.every((rim) => new Set(rim.particles).size >= 3));
    assert.ok(nclose(mesh.masses.reduce((a, b) => a + b), 0.25, 1e-14));
  });

  it("rejects incidence that would fold a complete triangular chart onto one edge", () => {
    const a = point(0, 0);
    const b = point(1, 0);
    const c = point(0.5, Math.sqrt(3) / 2);
    const panel: IAutoMovieGarmentPanel = { id: "panel", grain: point(1, 0),
      edges: [edge("a", [a, b]), edge("b", [b, c]), edge("c", [c, a])] };
    const refused = AutoMovieCoreGarmentSeams.compile(
      { panels: [panel, { ...panel, id: "copy" }] },
      ["a", "b", "c"].map((id: string) => ({
        id, a: [span("panel", id, 0, 1)], b: [span("copy", id, 1, 0)],
      })),
    );
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, /nonmanifold|Collapsed/);
  });

  it("pairs opposite half-edges, preserving both charts and open cycles through refinement", () => {
    for (const n of [1, 3, 16]) {
      const mesh: IAutoMovieGarmentTopology = compile(pattern(n), [curve, side]);
      // The convex and concave bulges cancel. Two square metres less the dart's wedge of 0.03 remain.
      assert.ok(nclose(mesh.masses.reduce((a: number, b: number): number => a + b), 0.25 * 1.97, 1e-13));
      assert.equal(mesh.rims.length, 2);
      assert.deepEqual(mesh.rims.map((rim) => [...new Set(rim.names)]).sort(), [["hem"], ["waist"]]);
      const stitch = mesh.seams[0]!;
      assert.deepEqual(stitch.notches.filter(Boolean), ["balance", "hip"]);
      assert.ok(nclose(mesh.flat[stitch.a[stitch.notches.indexOf("hip")]!]!.y, 0.5, 1e-14));
      assert.ok(nclose(mesh.flat[stitch.a[stitch.notches.indexOf("balance")]!]!.y, 0.25, 1e-14));
      assert.ok(nclose(mesh.flat[stitch.a[0]!]!.y, 0));
      assert.ok(nclose(mesh.flat[stitch.a.at(-1)!]!.y, 1));
      const directed: Set<string> = new Set();
      for (let i: number = 0; i < mesh.indices.length; ++i) {
        const j: number = i % 3 === 2 ? i - 2 : i + 1;
        directed.add(`${mesh.indices[i]}:${mesh.indices[j]}`);
      }
      for (const [i, a] of stitch.a.entries()) {
        const b: number = stitch.b[i]!;
        assert.notEqual(a, b);
        assert.equal(mesh.particles[a], mesh.particles[b]);
        assert.ok(nclose(mesh.flat[a]!.x - mesh.flat[b]!.x, 1, 1e-14));
        assert.ok(nclose(mesh.flat[a]!.y, mesh.flat[b]!.y, 1e-14));
        if (i > 0) {
          assert.ok(directed.has(`${stitch.a[i - 1]}:${a}`));
          assert.ok(directed.has(`${b}:${stitch.b[i - 1]}`));
        }
      }
      const tip: number = mesh.flat.findIndex((p) => p.x === 0.5 && p.y === 0.7);
      const [right, left] = [0.6, 0.4].map((x) =>
        mesh.flat.findIndex((p) => p.y === 1 && nclose(p.x, x))) as [number, number];
      assert.equal(mesh.particles[right], mesh.particles[left]);
      // Each leg bounds the cloth on its own side of the cut.
      assert.ok(directed.has(`${right}:${tip}`) && directed.has(`${tip}:${left}`));
      assert.ok(!directed.has(`${tip}:${right}`) && !directed.has(`${left}:${tip}`));
    }
  });

  it("sews each dart closed and brings every outline vertex within a spacing", () => {
    for (const spacing of [0.3, 0.1, 0.04]) {
      const result = AutoMovieCoreGarmentSeams.compile(pattern(1), [curve, side], 0.25, spacing);
      assert.ok(result.success, JSON.stringify(result));
      const mesh: IAutoMovieGarmentTopology = result.value;
      // GarmentCode meshes no cloth between the legs, so the wedge has no mass.
      assert.ok(nclose(mesh.masses.reduce((a, b) => a + b), 0.25 * 1.97, 1e-13));
      const faces: Map<string, number> = new Map();
      for (let i: number = 0; i < mesh.indices.length; ++i) {
        const a: number = mesh.particles[mesh.indices[i]!]!;
        const b: number = mesh.particles[mesh.indices[i % 3 === 2 ? i - 2 : i + 1]!]!;
        const key: string = `${Math.min(a, b)}:${Math.max(a, b)}`;
        faces.set(key, (faces.get(key) ?? 0) + 1);
      }
      const distance = (a: number, b: number): number => Math.hypot(
        mesh.flat[a]!.x - mesh.flat[b]!.x, mesh.flat[a]!.y - mesh.flat[b]!.y,
      );
      const dart = mesh.seams.find(({ id }) => id === "front.top.dart0")!;
      for (const seam of mesh.seams)
        for (let i: number = 1; i < seam.a.length; ++i) {
          assert.ok(distance(seam.a[i - 1]!, seam.a[i]!) <= spacing * (1 + 1e-12));
          assert.ok(distance(seam.b[i - 1]!, seam.b[i]!) <= spacing * (1 + 1e-12));
          const [a, b] = [seam.a[i - 1]!, seam.a[i]!].map((v) => mesh.particles[v]!) as [number, number];
          assert.equal(faces.get(`${Math.min(a, b)}:${Math.max(a, b)}`), 2);
        }
      assert.deepEqual(mesh.flat[dart.a.at(-1)!], { x: 0.5, y: 0.7 });
      // Two widths of a metre less the dart's mouth.
      const waist = mesh.rims.find(({ names }) => names[0] === "waist")!;
      const rim: Set<number> = new Set(waist.particles);
      let length: number = 0;
      for (let i: number = 0; i < mesh.indices.length; ++i) {
        const u: number = mesh.indices[i]!;
        const v: number = mesh.indices[i % 3 === 2 ? i - 2 : i + 1]!;
        const [a, b] = [mesh.particles[u]!, mesh.particles[v]!] as const;
        if (rim.has(a) && rim.has(b) &&
            faces.get(`${Math.min(a, b)}:${Math.max(a, b)}`) === 1)
          length += distance(u, v);
      }
      assert.ok(nclose(length, 1.8, 1e-12));
    }
  });

  it("spreads the vertices of sampled sides evenly and keeps corners", () => {
    // The sides were sampled at different heights.
    const tube = (sampled: boolean): IAutoMovieGarmentPattern => ({ panels: [{
      id: "tube", grain: point(0, 1), edges: [
        edge("hem", [point(0, 0), point(1, 0)], "hem"),
        { ...edge("right", [point(1, 0), point(1, 0.5), point(1, 1)]), sampled },
        edge("top", [point(1, 1), point(0, 1)], "top"),
        { ...edge("left", [point(0, 1), point(0, 0.505), point(0, 0)]), sampled },
      ],
    }] });
    const close: IAutoMovieGarmentSeam = {
      id: "close", a: [span("tube", "right", 0, 1)], b: [span("tube", "left", 1, 0)],
    };
    for (const [sampled, right, left] of [
      [true, [0, 1 / 3, 2 / 3, 1], [0, 1 / 3, 2 / 3, 1]],
      // Corners 5 mm apart on the metre are one.
      [false, [0, 0.25, 0.5, 0.75, 1], [0, 0.2525, 0.505, 0.7525, 1]],
    ] as const) {
      const result = AutoMovieCoreGarmentSeams.compile(tube(sampled), [close], 0.25, 0.34);
      assert.ok(result.success, JSON.stringify(result));
      const { flat, seams: [seam] } = result.value;
      for (const [side, heights] of [[seam!.a, right], [seam!.b, left]] as const) {
        assert.equal(side.length, heights.length);
        for (const [i, v] of side.entries()) assert.ok(nclose(flat[v]!.y, heights[i]!, 1e-14));
      }
    }
  });

  it("refuses a dart that cannot be sewn closed", () => {
    const [front, back] = pattern(1).panels as [IAutoMovieGarmentPanel, IAutoMovieGarmentPanel];
    for (const [darts, reason] of [
      [[{ edge: "top", from: 0.4, to: 0.6, apex: point(0.45, 0.7) }], /Unequal dart legs/],
      [[{ edge: "top", from: 0.3, to: 0.6, apex: point(0.55, 0.7) },
        { edge: "top", from: 0.5, to: 0.8, apex: point(0.35, 0.7) }], /Overlapping dart mouths/],
      [[{ edge: "side", from: 0.4, to: 0.6, apex: point(0.3, 0.5) }], /Duplicate seam ownership/],
    ] as const) {
      const result = AutoMovieCoreGarmentSeams.compile(
        { panels: [{ ...front, darts }, back] }, [curve, side],
      );
      assert.ok(!result.success);
      assert.match(result.errors[0]!.reason, reason);
    }
  });

  it("keeps coincident loose panels disjoint", () => {
    const panel: IAutoMovieGarmentPanel = pattern(1).panels[0]!;
    const loose: IAutoMovieGarmentPanel = { ...panel, edges: panel.edges.map((e) => ({ ...e, opening: "free" })) };
    const mesh = compile({ panels: [loose, { ...loose, id: "copy" }] }, []);
    assert.equal(mesh.rims.length, 2);
    // Only each panel's own dart joins two of its vertices.
    assert.equal(mesh.masses.length, mesh.flat.length - 2);
  });

  it("requires explicit signed ease and preserves each rest length", () => {
    const original: IAutoMovieGarmentPattern = pattern(1);
    const back: IAutoMovieGarmentPanel = original.panels[1]!;
    const changed: IAutoMovieGarmentPattern = { panels: [original.panels[0]!, {
      ...back, edges: back.edges.map((e) => e.id === "side"
        ? { ...e, points: [point(1, 0), point(1.375, 0.5), point(1, 1)] } : e),
    }] };
    assert.ok(!AutoMovieCoreGarmentSeams.compile(changed, [curve, side]).success);
    for (const ease of [-0.25, "spread"] as const) {
      const mesh = compile(changed, [curve, { ...side, ease }]);
      const stitch = mesh.seams[1]!;
      assert.ok(nclose(mesh.flat[stitch.b[1]!]!.x, 1.375));
      assert.ok(nclose(mesh.flat[stitch.a[1]!]!.y, 0.5));
    }
  });

  it("refuses crossed notches, gaps, same winding, and duplicate ownership", () => {
    assert.ok(!AutoMovieCoreGarmentSeams.compile(pattern(2, true), [curve, side]).success);
    for (const bad of [
      [curve, { ...side, b: [span("back", "side", 0, 1)] }],
      [curve, { ...side, a: [span("front", "side", 0, 0.4), span("front", "side", 0.5, 1)] }],
      [curve, side, { ...side, id: "third" }],
      [curve, { ...side, ease: NaN }],
    ]) assert.ok(!AutoMovieCoreGarmentSeams.compile(pattern(1), bad).success);
    const result = AutoMovieCoreGarmentSeams.compile(pattern(1), [curve], Infinity);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((e) => e.path), [
      "density", "panels[front].edges[side]", "panels[back].edges[side]",
    ]);
  });
});
