import type {
  IAutoMovieConstructionLoft,
  IAutoMovieMeshTopology,
  IAutoMovieModel,
  IAutoMoviePartBoundary,
  IAutoMoviePartLeaf,
  IAutoMoviePartSeamPolicy,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { drawPartSeams } from "./drawPartSeams";
import { prepareLoftAxes } from "./prepareLoftAxes";
import { provePartSeam } from "./provePartSeam";

const R: number = 0.05;
const H: number = 0.1;
const G0: IAutoMoviePartSeamPolicy = { continuity: "G0", distance: 1e-4 };
const G1: IAutoMoviePartSeamPolicy = { continuity: "G1", distance: 1e-4, angle: 1 };

/** Four marked knots, of which the east one stands `east` times as far out as the others. */
const ring = (r: number, east: number = 1): IAutoMovieConstructionLoft.IKnot[] => [
  { point: [r * east, 0], mark: "east" },
  { point: [0, r], mark: "north" },
  { point: [-r, 0], mark: "west" },
  { point: [0, -r], mark: "south" },
];

interface IEndForm {
  readonly strip?: number;
  readonly cap?: "keep" | "remove";
}

/** A round leaf of height `H` with a boundary at each end. */
function leaf(
  bottom: number, top: number, bore?: number, first: IEndForm = {}, last: IEndForm = {}, east: number = 1,
): IAutoMoviePartLeaf {
  const wall = (name: string, from: number, to: number): IAutoMovieConstructionLoft.ILoop => ({
    name,
    sections: [{ station: 0, outline: ring(from, east) }, { station: H, outline: ring(to, east) }],
  });
  return drawnLeaf(
    [wall("outer", bottom, top), ...(bore === undefined ? [] : [{ ...wall("bore", bore, bore), hole: true }])],
    first, last,
  );
}

/** A leaf that is drawn as upright loops of height `H`, with a boundary at each end. */
function drawnLeaf(
  loops: IAutoMovieConstructionLoft.ILoop[], first: IEndForm = {}, last: IEndForm = {},
): IAutoMoviePartLeaf {
  const drawing: IAutoMovieConstructionLoft = {
    type: "loft", name: "wall", axis: { type: "level", origin: null }, loops,
  };
  const boundary = (end: "first" | "last", { strip = 0, cap = "remove" }: IEndForm): IAutoMoviePartBoundary => ({
    feature: "drawing", profile: drawing, loop: "outer", end, strip, cap, material: "steel", uv: "continuous",
  });
  return {
    type: "leaf",
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: R, inner: 0 }, { y: H, outer: R, inner: 0 }] },
      material: "steel",
      weight: { type: "density", kgPerM3: 1000 },
    },
    ports: {
      bottom: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      top: { frame: { xyz: [0, H, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
    drawing,
    boundaries: { bottom: boundary("first", first), top: boundary("last", last) },
  };
}

type IPlacing = Pick<IAutoMoviePartUse, "scale" | "mirror">;

/**
 * Stack parts on each other and join each to the next by a seam, in the order asked for.
 *
 * @param whole The size and the reflection of the stack.
 * @param each Those of its parts, by their places in it.
 */
function assemble(
  parts: readonly IAutoMoviePartLeaf[], policy: IAutoMoviePartSeamPolicy, order: readonly number[],
  whole: IPlacing = {}, each: readonly IPlacing[] = [],
) {
  const compiled = AutoMovieGeometryModel.assemblePart({
    id: "stack",
    root: {
      ...whole,
      part: {
        type: "assembly",
        base: "p0",
        uses: Object.fromEntries(parts.map((part, i) => [`p${i}`, { ...each[i], part, detail: "high" as const }])),
        joins: Object.fromEntries(parts.slice(1).map((_, i) => [`j${i}`, {
          type: "fixed" as const, from: { use: `p${i}`, name: "top" }, to: { use: `p${i + 1}`, name: "bottom" },
        }])),
        seams: order.map((i) => ({
          a: { use: `p${i}`, name: "top" }, b: { use: `p${i + 1}`, name: "bottom" }, policy,
        })),
      },
    },
  });
  assert.ok(compiled.success, JSON.stringify(compiled));
  return compiled.value;
}

const stack = (...input: Parameters<typeof assemble>) =>
  AutoMovieGeometryModel.realizePartAppearance(assemble(...input));

/** All drawings of a model in its own frame, with their topology as one mesh. */
function read(model: IAutoMovieModel) {
  const mesh = mergeMeshes(model.parts.map(({ geometry, transform }) => {
    assert.ok(geometry.type === "mesh");
    return transformMesh(geometry.mesh, transform!);
  }));
  const topology: IAutoMovieMeshTopology = inspectMeshTopology(mesh);
  const heights: number[] = [...mesh.indices!].map((vertex) => mesh.positions[3 * vertex + 1]!);
  return {
    topology,
    positions: Array.from(mesh.positions),
    /** Triangles that lie in the section at a height. */
    lying: (y: number): number => heights.filter((_, i) =>
      i % 3 === 0 && heights.slice(i, i + 3).every((height) => Math.abs(height - y) < 1e-9)).length,
    /** Greatest reach along x of the corners at a height. */
    reach: (y: number): number => Math.max(...Array.from({ length: mesh.positions.length / 3 }, (_, v) =>
      Math.abs(mesh.positions[3 * v + 1]! - y) < 1e-9 ? mesh.positions[3 * v]! : -Infinity)),
  };
}

test("a part with a seam at both ends loses both of its caps, whichever seam is stated first", () => {
  const wall: IAutoMoviePartLeaf = leaf(R, R);
  for (const order of [[0, 1], [1, 0]]) {
    const drawn = stack([wall, wall, wall], G1, order);
    assert.ok(drawn.success, JSON.stringify(drawn));
    const { topology, lying } = read(drawn.value);
    assert.deepEqual([lying(H), lying(2 * H)], [0, 0], `order ${order}`);
    assert.ok(lying(0) > 0 && lying(3 * H) > 0, "the outer caps stay");
    assert.ok(topology.watertight && !topology.nonManifoldEdges && !topology.degenerate);
    // The cubic spline through four corners of a square encloses 61/20 of the squared radius.
    // The walls are drawn within 1 mm of it.
    const volume: number = 3.05 * R * R * 3 * H;
    assert.ok(Math.abs(topology.volume - volume) <= 0.005 * volume, `${topology.volume} m3 for ${volume} m3`);
  }
});

test("a part that takes the mesh of its seam draws no loft of its own", () => {
  const wall: IAutoMoviePartLeaf = leaf(R, R);
  const draws = (order: readonly number[]): number => {
    let count: number = 0;
    const drawn = AutoMovieGeometryModel.realizePartAppearance(assemble([wall, wall, wall], G1, order), {
      drawingOf: (form) => {
        ++count;
        return AutoMovieGeometryModel.drawForm(form);
      },
    });
    assert.ok(drawn.success, JSON.stringify(drawn));
    return count;
  };
  // Equal parts share one drawing without seams, and two seams reach all three parts.
  assert.equal(draws([]), 1);
  assert.equal(draws([0, 1]), 0);
});

test("caps that are kept stay on both sides of the joint", () => {
  const drawn = stack([leaf(R, R, undefined, {}, { cap: "keep" }), leaf(R, R, undefined, { cap: "keep" })], G0, [0]);
  assert.ok(drawn.success, JSON.stringify(drawn));
  assert.ok(read(drawn.value).lying(H) > 0);
  for (const { geometry } of drawn.value.parts)
    assert.ok(geometry.type === "mesh" && inspectMeshTopology(geometry.mesh).watertight);
});

test("a gap within the distance of the seam is closed, and one of another loop is refused", () => {
  // The rings lie 0.05 mm apart where the seam allows 0.1 mm.
  const drawn = stack([leaf(R, R), leaf(R + 5e-5, R + 5e-5)], G0, [0]);
  assert.ok(drawn.success, JSON.stringify(drawn));
  const { topology, lying } = read(drawn.value);
  assert.ok(topology.watertight && lying(H) === 0);

  // Two bores of different width meet without a seam of their own.
  const open = stack([leaf(R, R, 0.02), leaf(R, R, 0.021)], G0, [0]);
  assert.ok(!open.success && open.value);
  assert.ok(open.errors.some(({ kind, reason }) => kind === "range" && /open edges/.test(reason)));
  for (const { geometry } of open.value.parts)
    assert.ok(geometry.type === "mesh" && inspectMeshTopology(geometry.mesh).watertight);
});

test("Reject a seam strip that folds through its axis or an inner wall", () => {
  const accepted: string[] = [];
  for (const scale of [1, 2]) {
    for (const bore of [undefined, 0.02 * scale]) {
      const r = (bore ?? 0) + 0.005 * scale;
      const strip = 0.08;
      // At a quarter of the strip the change in slope moves the east corner
      // in by 9/64 of the strip length for each unit of slope.
      assert.ok(r - 9 / 64 * scale * strip < (bore ?? 0));
      const drawn = stack([leaf(r + scale * H, r, bore), leaf(r, r, bore, { strip })], G1, [0]);
      if (drawn.success) {
        accepted.push(`radius ${r}, bore ${bore}`);
        continue;
      }
      assert.ok(drawn.value && drawn.errors.some(({ kind, reason }) =>
        kind === "range" && /cross|fold/i.test(reason)));
      for (const { geometry } of drawn.value.parts)
        assert.ok(geometry.type === "mesh" && inspectMeshTopology(geometry.mesh).watertight);
    }
  }
  assert.deepEqual(accepted, []);
});

test("a thin seam wall stays outside the bore when its cubic bend fits", () => {
  for (const scale of [1, 2, 1]) {
    const r = 0.025 * scale;
    const bore = 0.024 * scale;
    const strip = 0.08;
    const slope = 0.02 * scale;
    assert.ok(4 * strip * slope / 27 < r - bore);
    const drawn = stack([leaf(r + H * slope, r, bore), leaf(r, r, bore, { strip })], G1, [0]);
    assert.ok(drawn.success, JSON.stringify(drawn.success || drawn.errors));
    assert.ok(read(drawn.value).topology.watertight);
  }
});

test("a strip on one side takes the whole angle, and strips at both ends of a part bend apart", () => {
  const strip: number = 0.05;
  const lean: number = 0.2;
  // Only the cone may bend, so it starts upright like the wall below it. The cubic from an
  // upright start to the slope of the cone stands at 7/64 of the strip's widening after a quarter.
  const cone: IAutoMoviePartLeaf = leaf(R, R + lean * H, undefined, { strip });
  const one = stack([leaf(R, R), cone], G1, [0]);
  assert.ok(one.success, JSON.stringify(one));
  const expected: number = R + 7 / 64 * lean * strip;
  const reach: number = read(one.value).reach(H + strip / 4);
  assert.ok(Math.abs(reach - expected) <= 1e-6, `${reach} m for ${expected} m`);

  // A wall between two cones leans at both of its ends.
  const [below, above] = [leaf(R + lean * H, R), leaf(R, R + lean * H)];
  const middle = (depth: number): IAutoMoviePartLeaf => leaf(R, R, undefined, { strip: depth }, { strip: depth });
  const both = stack([below, middle(0.04), above], G1, [1, 0]);
  assert.ok(both.success, JSON.stringify(both));
  const { topology, reach: reachOf } = read(both.value);
  assert.ok(topology.watertight);
  // It keeps the lean of its neighbours: 9/64 of slope times strip aside after a quarter.
  for (const y of [H + 0.01, 2 * H - 0.01])
    assert.ok(Math.abs(reachOf(y) - (R - 9 / 64 * lean * 0.04)) <= 1e-6, `${reachOf(y)} m at ${y} m`);
  assert.ok(Math.abs(reachOf(H + 0.04) - R) <= 1e-9 && Math.abs(reachOf(2 * H - 0.04) - R) <= 1e-9);

  const crossed = stack([below, middle(0.06), above], G1, [0, 1]);
  assert.ok(!crossed.success);
  assert.ok(crossed.errors.some(({ kind }) => kind === "conflict"));
});

test("a joined stack of another size or side is the stated one at that size, bent strips too", () => {
  const parts = [leaf(R, R, undefined, {}, {}, 1.2), leaf(R, R + 0.02, undefined, { strip: 0.05 }, {}, 1.2)];
  const stated = stack(parts, G1, [0]);
  assert.ok(stated.success, JSON.stringify(stated));
  const own = read(stated.value);
  for (const scale of [2, 0.5])
    for (const mirror of [undefined, "x"] as const) {
      const drawn = stack(parts, G1, [0], { scale, ...(mirror && { mirror }) });
      assert.ok(drawn.success, JSON.stringify(drawn));
      const { topology, positions, lying } = read(drawn.value);
      assert.equal(positions.length, own.positions.length);
      for (const [i, place] of positions.entries()) {
        const wanted: number = (mirror && i % 3 === 0 ? -scale : scale) * own.positions[i]!;
        assert.ok(Math.abs(place - wanted) <= 1e-12, `${place} m for ${wanted} m`);
      }
      assert.ok(topology.watertight && !topology.nonManifoldEdges && !topology.degenerate);
      const volume: number = scale ** 3 * own.topology.volume;
      assert.ok(Math.abs(topology.volume - volume) <= 1e-9 * volume, `${topology.volume} m3 for ${volume} m3`);
      assert.equal(lying(scale * H), 0);
    }
});

test("the gap that a seam allows grows with its assembly", () => {
  const apart = (gap: number) => [leaf(R, R), leaf(R + gap, R + gap)];
  for (const scale of [4, 0.25]) {
    const within = stack(apart(5e-5), G0, [0], { scale });
    assert.ok(within.success, JSON.stringify(within));
    assert.ok(read(within.value).topology.watertight);
    // The four knots stand farthest apart, by the whole gap.
    const refused = stack(apart(1.5e-4), G0, [0], { scale });
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map(({ kind }) => kind), ["range"]);
    const { value } = refused.errors[0]!;
    assert.ok(Math.abs(Number(value) - 1.5e-4 * scale) <= 1e-12, `${value} m at ${scale}`);
  }
});

test("a part joins a reflected one whose ring lies on its own", () => {
  // Seen from above both rings run the same way, and the reflection turns the upper one round.
  const wall = (north: number, south: number): IAutoMoviePartLeaf => {
    const outline: IAutoMovieConstructionLoft.IKnot[] = [
      { point: [R, 0] }, { point: [0, north] }, { point: [-R, 0] }, { point: [0, -south] },
    ];
    return drawnLeaf([{ name: "outer", sections: [{ station: 0, outline }, { station: H, outline }] }]);
  };
  const long: number = 1.2 * R;
  for (const policy of [G0, G1]) {
    const drawn = stack([wall(long, R), wall(R, long)], policy, [0], {}, [{}, { mirror: "z" }]);
    assert.ok(drawn.success, JSON.stringify(drawn));
    const { topology, lying } = read(drawn.value);
    assert.ok(topology.watertight && !topology.nonManifoldEdges && !topology.degenerate);
    assert.ok(topology.volume > 0 && lying(H) === 0);
  }
  // Without the reflection the long sides point apart.
  const apart = stack([wall(long, R), wall(R, long)], G0, [0]);
  assert.ok(!apart.success);
  assert.deepEqual(apart.errors.map(({ kind }) => kind), ["range"]);
});

test("equal parts of a stack prepare one axis for all proofs and drawings", () => {
  for (const count of [4, 8]) {
    const order: readonly number[] = Array.from({ length: count - 1 }, (_, i) => i);
    const { seams } = assemble(Array.from({ length: count }, () => leaf(R, R)), G1, order);
    const draw = (axisOf: ReturnType<typeof prepareLoftAxes>, proofOf: () => typeof axisOf) => {
      const issues: ModelIssues = new ModelIssues();
      const claimed: Parameters<typeof provePartSeam>[3] = new Map();
      const proven = seams.flatMap((seam) =>
        provePartSeam(seam, "high", "high", claimed, issues, proofOf()) ?? []);
      const drawn = drawPartSeams(proven, issues, axisOf);
      assert.deepEqual(issues.errors, []);
      assert.equal(drawn.length, count);
      return drawn.map(({ mesh }) => mesh);
    };
    const prepare = prepareLoftAxes();
    const prepared: Set<unknown> = new Set();
    let reads: number = 0;
    const shared: typeof prepare = (loft) => {
      ++reads;
      const axis = prepare(loft);
      prepared.add(axis);
      return axis;
    };
    const together = draw(shared, () => shared);
    assert.equal(prepared.size, 1);
    // Each seam reads both of its sides and each drawing its own, which are the
    // preparations of a pass that keeps none.
    assert.equal(reads, 2 * (count - 1) + count);
    assert.deepEqual(together, draw(prepareLoftAxes(), () => prepareLoftAxes()));
  }
});
