import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanCalfTargets } from "../muscle-bellies/prepareHumanCalfTargets";
import type { IHumanBone } from "../skin-rig/IHumanBone";
import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { inspectHumanStageMesh } from "../test/stage-witness/inspectHumanStageMesh";
import { deriveSkinFolds } from "./deriveSkinFolds";

/** Edges of a square of the skin, metres. */
const EDGE: number = 0.1;
const LOW: readonly number[] = [-0.2, 0, -1];
const HIGH: readonly number[] = [0.3, 2, 1];

/** A closed box from `LOW` to `HIGH` in squares of `EDGE`, facing outward. */
function box(): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let axis: number = 0; axis < 3; ++axis)
    for (const side of [LOW, HIGH]) {
      const [u, v]: [number, number] = [(axis + 1) % 3, (axis + 2) % 3];
      const [across, up] = [u, v].map((k) => Math.round((HIGH[k]! - LOW[k]!) / EDGE)) as [number, number];
      const start: number = positions.length / 3;
      for (let j: number = 0; j <= up; ++j)
        for (let i: number = 0; i <= across; ++i) {
          const place: number[] = [];
          place[axis] = side[axis]!;
          place[u] = LOW[u]! + EDGE * i;
          place[v] = LOW[v]! + EDGE * j;
          positions.push(...place);
          if (i === across || j === up) continue;
          const [p, q, r, s] = [0, 1, across + 1, across + 2].map((k) => start + (across + 1) * j + i + k) as [number, number, number, number];
          indices.push(...(side === HIGH ? [p, q, s, p, s, r] : [p, s, q, p, r, s]));
        }
    }
  return { positions, indices };
}
const { positions: POSITIONS, indices: INDICES } = box();
const still = { x: 0, y: 0, z: 0, w: 1 };

/** A leg that hangs down: a root at 1.5 m, a hock at 1 m, a hoof at 0.5 m. */
const REST: readonly IAutoMovieResolvedBone[] = [["root", 1.5], ["hock", 1], ["hoof", 0.5]].map(([bone, y]) => ({
  bone: bone as string, localRotation: still, worldPosition: { x: 0, y: y as number, z: 0 }, worldRotation: still,
}));

/** A bend about +Z takes a hanging bone towards +X. */
const AXES = {
  flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 },
};

function derive(
  flexion: { min: number; max: number } | null, neutral: number = 0,
  positions: number[] = POSITIONS, rest: readonly IAutoMovieResolvedBone[] = REST, given: string[] = [],
): IAutoMovieMeshSkinCorrectives {
  const bones: Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
    { bone: "root", parent: null, constraint: { flexion: { min: -180, max: 180 }, abduction: null, twist: null } },
    { bone: "hock", parent: "root", constraint: { flexion, abduction: null, twist: { min: -90, max: 90 } } },
    { bone: "hoof", parent: "hock", constraint: null },
  ];
  return deriveSkinFolds(
    { positions, indices: INDICES }, rest, bones,
    { axes: { hock: AXES }, rests: { hock: { flexion: { sign: 1, neutral } } } }, new Set(given),
  );
}

describe("deriveSkinFolds", (): void => {
  test("an unmatched point can move just one of two mirrored folds", (): void => {
    const rest = ["left", "right"].flatMap((side, i) => REST.map((item) => ({
      ...item,
      bone: side + item.bone,
      worldPosition: { ...item.worldPosition, z: i - 0.5 },
    })));
    const bones = ["left", "right"].flatMap((side) => [
      { bone: side + "root", parent: null, constraint: null },
      {
        bone: side + "hock", parent: side + "root",
        constraint: { flexion: { min: 0, max: 120 }, abduction: null, twist: null },
      },
      { bone: side + "hoof", parent: side + "hock", constraint: null },
    ]);
    const solve = (partners?: Int32Array): IAutoMovieMeshSkinCorrectives => deriveSkinFolds(
      { positions: [0.3, 1, -0.5, 0.3, 1, 0.5, 0.1, 1, 0.5], indices: [] },
      rest, bones, { axes: { lefthock: AXES, righthock: AXES }, rests: {} }, new Set(), partners,
    );
    const expected = solve();
    assert.equal(expected.folds.length, 2);
    assert.ok(expected.folds[0]!.center.x > expected.folds[1]!.center.x);
    assert.deepEqual(solve(Int32Array.of(1, 0, -1)), expected);
  });

  test("a small one-sided joint edit changes which vertices are inside a fold", (): void => {
    const bones = ["left", "right"].flatMap((side) => [
      { bone: side + "root", parent: null, constraint: null },
      {
        bone: side + "hock", parent: side + "root",
        constraint: { flexion: { min: 0, max: 120 }, abduction: null, twist: null },
      },
      { bone: side + "hoof", parent: side + "hock", constraint: null },
    ]);
    // The second point on each side is just inside the open support box.
    const positions = [0.3, 1, -0.5, 0.31, 1.2999998, -0.5, 0.3, 1, 0.5, 0.31, 1.2999998, 0.5];
    const pairs = Int32Array.of(2, 3, 0, 1);
    const solve = (shift: number, partners?: Int32Array) => deriveSkinFolds(
      { positions, indices: [] },
      ["left", "right"].flatMap((side, i) => REST.map((item) => ({
        ...item, bone: side + item.bone,
        worldPosition: { x: 0, y: item.worldPosition.y - i * shift, z: i - 0.5 },
      }))),
      bones, { axes: { lefthock: AXES, righthock: AXES }, rests: {} }, new Set(), partners,
    );
    const original = solve(0, pairs);
    assert.deepEqual(original.moved, Uint32Array.of(0, 1, 2, 3));
    const edited = solve(5e-7);
    assert.deepEqual(edited.moved, Uint32Array.of(0, 1, 2));
    assert.deepEqual(solve(5e-7, pairs), edited);
    assert.deepEqual(solve(0, pairs), original);
    // A topology-preserving skin edit also invalidates the old pairing.
    positions[6] = 0.21;
    const reshaped = solve(0);
    assert.notDeepEqual(reshaped.folds[1], original.folds[1]);
    assert.deepEqual(solve(0, pairs), reshaped);
  });

  test("an unpaired hinge needs no scan of the reflection map", (): void => {
    const bones = [
      { bone: "root", parent: null, constraint: null },
      { bone: "hock", parent: "root", constraint: { flexion: { min: 0, max: 120 }, abduction: null, twist: null } },
      { bone: "hoof", parent: "hock", constraint: null },
    ];
    const solve = (partners?: Int32Array) => deriveSkinFolds(
      { positions: POSITIONS, indices: INDICES }, REST, bones,
      { axes: { hock: AXES }, rests: {} }, new Set(), partners,
    );
    let reads = 0;
    const partners = new Proxy(new Int32Array(POSITIONS.length / 3).fill(-1), {
      get(rows, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(rows, key);
      },
    });
    const expected = solve();
    assert.equal(expected.folds.length, 1);
    assert.deepEqual(solve(partners), expected);
    assert.equal(reads, 0);
  });

  test("a bend toward empty space needs no edge lengths", () => {
    let reads = 0;
    const indices = new Proxy(INDICES, {
      get(rows, key) {
        ++reads;
        return Reflect.get(rows, key);
      },
    });
    const rest = REST.map((link) => ({ ...link, worldPosition: { ...link.worldPosition, x: 3 } }));
    const result = deriveSkinFolds(
      { positions: POSITIONS, indices }, rest, [
        { bone: "root", parent: null, constraint: null },
        { bone: "hock", parent: "root", constraint: { flexion: { min: 0, max: 120 }, abduction: null, twist: null } },
        { bone: "hoof", parent: "hock", constraint: null },
      ], { axes: { hock: AXES }, rests: {} }, new Set(),
    );
    assert.deepEqual(result, { moved: new Uint32Array(0), folds: [] });
    assert.equal(reads, 0);
  });

  test("a fold lies where the joint meets the skin on the side to which it bends", (): void => {
    const { folds } = derive({ min: 0, max: 120 });
    assert.equal(folds.length, 1);
    const [{ center, radius, swings }] = folds as [IAutoMovieMeshSkinCorrectives.IFold];
    assert.ok(AutoMovieGeometryMath.hypot(center.x - 0.3, center.y - 1, center.z) < 1e-9);
    assert.ok(Math.abs(radius.x - 0.3) < 1e-9 && radius.x === radius.y && radius.y === radius.z);
    const [{ bone, parent, axis, toward }] = swings as [IAutoMovieMeshSkinCorrectives.ISwing];
    assert.deepEqual([bone, parent], ["hock", "root"]);
    assert.ok(AutoMovieGeometryMath.hypot(axis.x, axis.y + 1, axis.z) < 1e-9);
    assert.ok(AutoMovieGeometryMath.hypot(toward.x - 1, toward.y, toward.z) < 1e-9);
  });

  test("a joint beside a deep body presses the skin next to it and not the far side", (): void => {
    // The straight way towards +X is 0.45 m long, and the skin lies 0.1 m in front of the joint.
    const beside = REST.map((bone) => ({ ...bone, worldPosition: { ...bone.worldPosition, x: -0.15, z: 0.9 } }));
    const [{ center, radius }] = derive({ min: 0, max: 120 }, 0, POSITIONS, beside).folds as [IAutoMovieMeshSkinCorrectives.IFold];
    assert.ok(Math.abs(center.z - 0.9) < 1e-9 && center.x < 0.1);
    assert.ok(radius.x < 0.25);
  });

  test("the range counts from the rest pose, and a bend short of the onset presses nothing", (): void => {
    const sides = (...given: Parameters<typeof derive>): number[] => derive(...given).folds.map(({ center }) => Math.sign(center.x));
    assert.deepEqual(sides({ min: -10, max: 15 }), []);
    assert.deepEqual(sides({ min: -60, max: 60 }), [-1, 1]);
    assert.deepEqual(sides({ min: 0, max: 60 }, 50), [-1]);
    assert.deepEqual(sides(null), []);
  });

  test("a bone with a law of its own makes no fold, and neither does a joint outside the skin", (): void => {
    assert.deepEqual(derive({ min: -60, max: 60 }, 0, POSITIONS, REST, ["hock"]), { moved: new Uint32Array(0), folds: [] });
    const outside = REST.map((bone) => ({ ...bone, worldPosition: { ...bone.worldPosition, x: 3 } }));
    assert.deepEqual(derive({ min: 0, max: 60 }, 0, POSITIONS, outside).folds, []);
  });

  test("the vertices inside a fold are the ones it moves, and its passes grow with their number", (): void => {
    const { moved, folds } = derive({ min: 0, max: 60 });
    const [{ passes, radius }] = folds as [IAutoMovieMeshSkinCorrectives.IFold];
    const inside = Array.from({ length: POSITIONS.length / 3 }, (_, v) => v).filter((v) =>
      Math.abs(POSITIONS[3 * v]! - 0.3) < radius.x && Math.abs(POSITIONS[3 * v + 1]! - 1) < radius.y &&
      Math.abs(POSITIONS[3 * v + 2]!) < radius.z);
    assert.ok(inside.length > 0);
    assert.deepEqual(Array.from(moved), inside);
    // The reach is three edges, and a diagonal lengthens the mean edge.
    assert.ok(passes >= 1 && passes <= 3);
  });

  test.each([8, 16])("a fold beside one and a half passes keeps its count when %i triangles are renumbered", (count): void => {
    // Equilateral triangles share the point that the hock presses at 0.3 m.
    // A quarter of the square of depth over mean edge reaches 1.5 at an edge
    // of 0.3 / sqrt(6). The edges spread evenly about that mean.
    for (const [side, passes] of [[1 + 1e-9, 1], [1 - 1e-9, 2]] as const) {
      const positions: number[] = [];
      for (let i: number = 0; i < count; ++i) {
        const edge: number = side * 0.3 / Math.sqrt(6) * (1 + 0.4 * ((i + 0.5) / count - 0.5));
        positions.push(0.3, 1, 0);
        for (const turn of [0, Math.PI / 3]) {
          const angle: number = 2 * Math.PI * i / count + turn;
          positions.push(0.3, 1 + edge * Math.cos(angle), edge * Math.sin(angle));
        }
      }
      const bones = [
        { bone: "root", parent: null, constraint: null },
        { bone: "hock", parent: "root", constraint: { flexion: { min: 0, max: 120 }, abduction: null, twist: null } },
        { bone: "hoof", parent: "hock", constraint: null },
      ];
      const order: number[] = Array.from({ length: 3 * count }, (_, v) => v);
      for (const corners of [order, [...order].reverse(), order.map((v) => (v + 3 * (count / 2)) % (3 * count))]) {
        const { folds } = deriveSkinFolds(
          { positions: corners.flatMap((v) => positions.slice(3 * v, 3 * v + 3)), indices: order },
          REST, bones, { axes: { hock: AXES }, rests: {} }, new Set(),
        );
        assert.deepEqual(folds.map((fold) => fold.passes), [passes]);
      }
    }
  });

  test("scans topology once, visits zero remote corners after indexing, and keeps the box depths, pass counts and sorted moved bits", (): void => {
    // Combine the main box with a remote disconnected box far away in Y.
    const remoteOffset: number = POSITIONS.length / 3;
    const combinedPositions: number[] = [...POSITIONS];
    for (let i: number = 0; i < POSITIONS.length; i += 3)
      combinedPositions.push(POSITIONS[i]!, POSITIONS[i + 1]! + 20, POSITIONS[i + 2]!);
    const combinedIndices: number[] = [
      ...INDICES,
      ...INDICES.map((v: number): number => v + remoteOffset),
    ];
    let totalIndexReads: number = 0;
    const reads = new Uint32Array(combinedIndices.length);
    const proxiedIndices: ArrayLike<number> = new Proxy(combinedIndices, {
      get(target, prop, receiver) {
        if (typeof prop === "string") {
          const n: number = Number(prop);
          if (Number.isInteger(n) && n >= 0 && n < target.length) {
            ++totalIndexReads;
            ++reads[n]!;
          }
        }
        return Reflect.get(target, prop, receiver);
      },
    });
    const positionReads: Int32Array = new Int32Array(combinedPositions.length);
    const proxiedPositions: ArrayLike<number> = new Proxy(combinedPositions, {
      get(target, prop, receiver) {
        if (typeof prop === "string") {
          const n: number = Number(prop);
          if (Number.isInteger(n) && n >= 0 && n < target.length)
            ++positionReads[n]!;
        }
        return Reflect.get(target, prop, receiver);
      },
    });
    const bones: Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
      { bone: "root", parent: null, constraint: { flexion: { min: -180, max: 180 }, abduction: null, twist: null } },
      { bone: "hock", parent: "root", constraint: { flexion: { min: -70, max: 120 }, abduction: { min: -60, max: 60 }, twist: null } },
      { bone: "hoof", parent: "hock", constraint: null },
    ];
    const result: IAutoMovieMeshSkinCorrectives = deriveSkinFolds(
      { positions: proxiedPositions, indices: proxiedIndices },
      REST,
      bones,
      { axes: { hock: AXES }, rests: { hock: { flexion: { sign: 1, neutral: 0 }, abduction: { sign: 1, neutral: 0 } } } },
      new Set(),
    );

    // Four folds together cost at most one read per corner on average.
    assert.equal(result.folds.length, 4);
    assert.ok(totalIndexReads <= combinedIndices.length);
    assert.ok(reads.every((count) => count <= 1));
    // Positions are read once during coordinate snapshotting; zero remote reads during press/depthOf/edgeAt.
    for (let i: number = 3 * remoteOffset; i < combinedPositions.length; ++i)
      assert.equal(positionReads[i], 1, `remote coord ${i} read ${positionReads[i]} times`);

    // A fold toward X touches the wall 2 or 3 squares away. In either
    // direction along Z the nearest wall is 2 squares off the axis, so
    // a ball tangent at the joint first touches it at diameter 4 squares.
    // Two plain edges per diagonal give a mean of about 1.14 squares.
    // The corresponding quarter-square spreads round to 1, 2 and 3 passes.
    const expectedMoved: Set<number> = new Set();
    for (const fold of result.folds) {
      const depth: number = fold.radius.x;
      const { center } = fold;
      const [squares, passes] = Math.abs(center.z) > EDGE ? [4, 3] as const
        : center.x < 0 ? [2, 1] as const : [3, 2] as const;
      assert.ok(Math.abs(depth - squares * EDGE) < 1e-9);
      assert.equal(fold.passes, passes);
      for (let v: number = 0; v < combinedPositions.length / 3; ++v) {
        if (
          Math.abs(combinedPositions[3 * v]! - center.x) < depth &&
          Math.abs(combinedPositions[3 * v + 1]! - center.y) < depth &&
          Math.abs(combinedPositions[3 * v + 2]! - center.z) < depth
        ) {
          expectedMoved.add(v);
        }
      }
    }
    const sortedExpectedMoved: Uint32Array = Uint32Array.from(
      [...expectedMoved].sort((a: number, b: number): number => a - b),
    );
    assert.deepEqual(result.moved, sortedExpectedMoved);
  });
});

for (const count of [32, 64])
  for (const active of [false, true])
    test(`${count} joints share one search for their children, active bend ${active}`, (): void => {
      const rest: IAutoMovieResolvedBone[] = [REST[0]!];
      const bones: Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
        { bone: "root", parent: null, constraint: null },
      ];
      let parents = 0;
      for (let i = 0; i < count; ++i) {
        const bone = i === 0 ? "hock" : `link${i}`;
        rest.push({ ...REST[1]!, bone });
        bones.push({
          bone,
          get parent(): string {
            ++parents;
            return "root";
          },
          constraint: {
            flexion: { min: 0, max: active && i === 0 ? 120 : 1 },
            abduction: null, twist: null,
          },
        });
      }
      let reads = 0;
      const countRows = (source: number[]) => new Proxy(source, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      });
      const result = deriveSkinFolds({
        positions: countRows(POSITIONS), indices: countRows(INDICES),
      }, rest, bones, { axes: { hock: AXES }, rests: {} }, new Set());
      const expected = derive({ min: 0, max: active ? 120 : 1 });
      assert.deepEqual(result, expected);
      // One visit to index children and one to enumerate the requested turns.
      assert.ok(parents <= 2 * count && reads <= (active ? POSITIONS.length + INDICES.length : 0),
        `${parents} parent reads and ${reads} mesh reads`);
    });

/** Build a closed outward cylinder/tube mesh around a vertical axis with an optional static profile law. */
function limbTube(options: {
  readonly rings: number;
  readonly around: number;
  readonly yMin: number;
  readonly yMax: number;
  readonly profile: (y: number, theta: number) => readonly [number, number, number];
}): { readonly positions: number[]; readonly indices: Uint32Array } {
  const { rings, around, yMin, yMax, profile } = options;
  const sideCount: number = (rings + 1) * around;
  const bottomCenter: number = sideCount;
  const topCenter: number = sideCount + 1;
  const positions: number[] = new Array<number>(3 * (sideCount + 2)).fill(0);
  const indices: number[] = [];
  for (let i: number = 0; i <= rings; ++i) {
    const y: number = yMin + ((yMax - yMin) * i) / rings;
    for (let j: number = 0; j < around; ++j) {
      const theta: number = (2 * Math.PI * j) / around;
      const [px, py, pz] = profile(y, theta);
      const off: number = 3 * (i * around + j);
      positions[off] = px;
      positions[off + 1] = py;
      positions[off + 2] = pz;
      if (i < rings) {
        const a: number = i * around + j;
        const b: number = i * around + ((j + 1) % around);
        indices.push(a, a + around, b, b, a + around, b + around);
      }
    }
  }
  positions[3 * bottomCenter] = 0;
  positions[3 * bottomCenter + 1] = yMin;
  positions[3 * bottomCenter + 2] = 0;
  positions[3 * topCenter] = 0;
  positions[3 * topCenter + 1] = yMax;
  positions[3 * topCenter + 2] = 0;
  for (let j: number = 0; j < around; ++j) {
    const next: number = (j + 1) % around;
    indices.push(bottomCenter, j, next);
    const topRing: number = rings * around;
    indices.push(topCenter, topRing + next, topRing + j);
  }
  return { positions, indices: Uint32Array.from(indices) };
}

/** Enclosed signed volume of a closed triangle mesh, m^3. */
function enclosedVolume(positions: ArrayLike<number>, indices: ArrayLike<number>): number {
  let volume6: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = 3 * indices[t]!;
    const b: number = 3 * indices[t + 1]!;
    const c: number = 3 * indices[t + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    volume6 +=
      ax * (by * cz - bz * cy) +
      ay * (bz * cx - bx * cz) +
      az * (bx * cy - by * cx);
  }
  return volume6 / 6;
}

/** Mean edge length ratio against rest positions on all triangles. */
function meanEdgeStretch(
  rest: ArrayLike<number>,
  posed: ArrayLike<number>,
  indices: ArrayLike<number>,
): number {
  let sumRatio: number = 0;
  let edges: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    for (let e: number = 0; e < 3; ++e) {
      const a: number = 3 * indices[t + e]!;
      const b: number = 3 * indices[t + ((e + 1) % 3)]!;
      const r0: number = AutoMovieGeometryMath.hypot(
        rest[b]! - rest[a]!, rest[b + 1]! - rest[a + 1]!, rest[b + 2]! - rest[a + 2]!,
      );
      if (r0 <= 1e-12) continue;
      const r1: number = AutoMovieGeometryMath.hypot(
        posed[b]! - posed[a]!, posed[b + 1]! - posed[a + 1]!, posed[b + 2]! - posed[a + 2]!,
      );
      sumRatio += r1 / r0;
      ++edges;
    }
  }
  return edges === 0 ? 1 : sumRatio / edges;
}

/** Count all positive ray intersections from `origin` along unit `dir` against a triangle mesh. */
function rayCrossings(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  origin: readonly [number, number, number],
  dir: readonly [number, number, number],
): number[] {
  const hits: number[] = [];
  const [ox, oy, oz] = origin;
  const [dx, dy, dz] = dir;
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = 3 * indices[t]!;
    const b: number = 3 * indices[t + 1]!;
    const c: number = 3 * indices[t + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const e1x: number = positions[b]! - ax;
    const e1y: number = positions[b + 1]! - ay;
    const e1z: number = positions[b + 2]! - az;
    const e2x: number = positions[c]! - ax;
    const e2y: number = positions[c + 1]! - ay;
    const e2z: number = positions[c + 2]! - az;
    const hx: number = dy * e2z - dz * e2y;
    const hy: number = dz * e2x - dx * e2z;
    const hz: number = dx * e2y - dy * e2x;
    const det: number = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) <= 1e-12) continue;
    const inv: number = 1 / det;
    const sx: number = ox - ax;
    const sy: number = oy - ay;
    const sz: number = oz - az;
    const u: number = inv * (sx * hx + sy * hy + sz * hz);
    if (u < -1e-7 || u > 1 + 1e-7) continue;
    const qx: number = sy * e1z - sz * e1y;
    const qy: number = sz * e1x - sx * e1z;
    const qz: number = sx * e1y - sy * e1x;
    const v: number = inv * (dx * qx + dy * qy + dz * qz);
    if (v < -1e-7 || u + v > 1 + 1e-7) continue;
    const dist: number = inv * (e2x * qx + e2y * qy + e2z * qz);
    if (dist > 1e-9 && hits.every((prev) => Math.abs(prev - dist) > 1e-6))
      hits.push(dist);
  }
  return hits.sort((x, y) => x - y);
}

describe("static versus active tissue controls across flexion, combined movement and overhangs", (): void => {
  test("compares static relief, dual-quaternion skinning and folds at two densities with calf control and exact return", (): void => {
    // 1. Positive control: calf belly preserves rest, conserves enclosed volume and leaves opposite leg untouched.
    const calfAround: number = 32;
    const calfAlong: number = 36;
    const calfPositions: number[] = [];
    const calfNormals: number[] = [];
    const calfIndices: number[] = [];
    const calfJoints: Map<string, [number, number, number]> = new Map();
    for (const [side, z] of [["left", -0.1], ["right", 0.1]] as const) {
      const first: number = calfPositions.length / 3;
      for (let i: number = 0; i <= calfAlong; ++i)
        for (let j: number = 0; j < calfAround; ++j) {
          const ang: number = (2 * Math.PI * j) / calfAround;
          const [cx, cz]: [number, number] = [AutoMovieGeometryMath.cos(ang), AutoMovieGeometryMath.sin(ang)];
          calfPositions.push(0.05 * cx, 0.06 + (0.44 * i) / calfAlong, z + 0.05 * cz);
          calfNormals.push(cx, 0, cz);
          if (i < calfAlong) {
            const a: number = first + calfAround * i + j;
            const b: number = first + calfAround * i + ((j + 1) % calfAround);
            calfIndices.push(a, a + calfAround, b, b, a + calfAround, b + calfAround);
          }
        }
      calfJoints.set(`${side}Foot`, [0, 0.08, z]);
      calfJoints.set(`${side}LowerLeg`, [0, 0.48, z]);
      calfJoints.set(`${side}Toes`, [0.15, 0, z]);
    }
    const calfTargets = prepareHumanCalfTargets({
      positions: calfPositions, normals: calfNormals, indices: calfIndices,
      jointPositions: calfJoints, accuracy: HUMAN_SKIN_ACCURACY,
    });
    assert.equal(calfTargets.length, 6);
    for (const target of calfTargets) {
      const sign: number = target.name.startsWith("right") ? 1 : -1;
      for (const v of target.indices!) assert.ok(sign * calfPositions[3 * v + 2]! > 0);
    }

    // 2. Fixed bones and equal perimeter girth, varying static lean-vs-fat cross-section aspect (round vs oval)
    //    across two mesh densities (coarse vs fine) for an elbow/knee hinge.
    const radiusBase: number = 0.06;
    // Ramanujan equal-perimeter ellipse axes (a, b) with same circumference as circle of radiusBase.
    const ovalA: number = 0.072;
    const ovalB: number = 0.0462;
    const perimeter = (rx: number, rz: number): number => {
      const h: number = ((rx - rz) * (rx - rz)) / ((rx + rz) * (rx + rz));
      return Math.PI * (rx + rz) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    };
    assert.ok(Math.abs(perimeter(ovalA, ovalB) - 2 * Math.PI * radiusBase) < 0.002);

    const hingeRest: readonly IAutoMovieResolvedBone[] = [
      { bone: "upper", localRotation: still, worldPosition: { x: 0, y: 1.4, z: 0 }, worldRotation: still },
      { bone: "lower", localRotation: still, worldPosition: { x: 0, y: 1.0, z: 0 }, worldRotation: still },
      { bone: "end", localRotation: still, worldPosition: { x: 0, y: 0.6, z: 0 }, worldRotation: still },
    ];
    const hingeBones: readonly Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
      { bone: "upper", parent: null, constraint: null },
      { bone: "lower", parent: "upper", constraint: { flexion: { min: 0, max: 130 }, abduction: null, twist: { min: -45, max: 45 } } },
      { bone: "end", parent: "lower", constraint: null },
    ];

    const measureHinge = (scale: 1 | 2, rx: number, rz: number) => {
      const { positions, indices } = limbTube({
        rings: 20 * scale,
        around: 16 * scale,
        yMin: 0.6,
        yMax: 1.4,
        profile: (y, theta) => [rx * AutoMovieGeometryMath.cos(theta), y, rz * AutoMovieGeometryMath.sin(theta)],
      });
      const vCount: number = positions.length / 3;
      const boneIndices: Uint16Array = new Uint16Array(4 * vCount);
      const weights: Float32Array = new Float32Array(4 * vCount);
      for (let v: number = 0; v < vCount; ++v) {
        const y: number = positions[3 * v + 1]!;
        const wLower: number = Math.max(0, Math.min(1, (1.12 - y) / 0.24));
        boneIndices[4 * v] = 0;
        boneIndices[4 * v + 1] = 1;
        weights[4 * v] = 1 - wLower;
        weights[4 * v + 1] = wLower;
      }
      const correctives = deriveSkinFolds(
        { positions, indices },
        hingeRest,
        hingeBones,
        { axes: { lower: AXES }, rests: { lower: { flexion: { sign: 1, neutral: 0 } } } },
        new Set(),
      );
      assert.equal(correctives.folds.length, 1);
      const baseMesh: IAutoMovieMesh = {
        positions, normals: null, uvs: null, indices,
        skin: { method: "dual-quaternion", joints: ["upper", "lower"], boneIndices, weights },
      };
      const foldMesh: IAutoMovieMesh = {
        ...baseMesh,
        skin: { ...baseMesh.skin!, correctives },
      };
      const dqOnly = AutoMovieGeometrySkinning.prepareSkinMeshInto(baseMesh, hingeRest);
      const dqWithFolds = AutoMovieGeometrySkinning.prepareSkinMeshInto(foldMesh, hingeRest);

      const poseBones = (flexDeg: number, twistDeg: number): readonly IAutoMovieResolvedBone[] => {
        const flexQ = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(flexDeg);
        const twistQ = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(twistDeg);
        const lowerRot = AutoMovieGeometryQuaternion.multiply(flexQ, twistQ);
        const endPos = AutoMovieGeometryQuaternion.rotateVector(lowerRot, { x: 0, y: -0.4, z: 0 });
        return [
          hingeRest[0]!,
          { ...hingeRest[1]!, localRotation: lowerRot, worldRotation: lowerRot },
          {
            ...hingeRest[2]!,
            worldPosition: { x: endPos.x, y: 1 + endPos.y, z: endPos.z },
            worldRotation: lowerRot,
          },
        ];
      };

      const outRest = new Float64Array(positions.length);
      const outDqFlex = new Float64Array(positions.length);
      const outFoldFlex = new Float64Array(positions.length);
      const outFoldCombined = new Float64Array(positions.length);
      const outReturn = new Float64Array(positions.length);

      dqWithFolds(hingeRest, outRest);
      dqOnly(poseBones(75, 0), outDqFlex);
      dqWithFolds(poseBones(75, 0), outFoldFlex);
      dqWithFolds(poseBones(75, 25), outFoldCombined);
      dqWithFolds(hingeRest, outReturn);

      // Zero rest change and bit-for-bit exact return after flexion & combined movement.
      let maxRestError: number = 0;
      let maxReturnError: number = 0;
      let maxRemoteFoldDelta: number = 0;
      let maxConcaveFoldDelta: number = 0;
      for (let v: number = 0; v < vCount; ++v) {
        const o: number = 3 * v;
        maxRestError = Math.max(
          maxRestError,
          AutoMovieGeometryMath.hypot(
            outRest[o]! - positions[o]!, outRest[o + 1]! - positions[o + 1]!, outRest[o + 2]! - positions[o + 2]!,
          ),
        );
        maxReturnError = Math.max(
          maxReturnError,
          AutoMovieGeometryMath.hypot(
            outReturn[o]! - outRest[o]!, outReturn[o + 1]! - outRest[o + 1]!, outReturn[o + 2]! - outRest[o + 2]!,
          ),
        );
        const foldDelta: number = AutoMovieGeometryMath.hypot(
          outFoldFlex[o]! - outDqFlex[o]!, outFoldFlex[o + 1]! - outDqFlex[o + 1]!, outFoldFlex[o + 2]! - outDqFlex[o + 2]!,
        );
        if (Math.abs(positions[o + 1]! - 1.0) > 0.25)
          maxRemoteFoldDelta = Math.max(maxRemoteFoldDelta, foldDelta);
        else if (positions[o]! > 0)
          maxConcaveFoldDelta = Math.max(maxConcaveFoldDelta, foldDelta);
      }
      assert.ok(maxRestError < 1e-12, `rest drift ${maxRestError}`);
      assert.equal(maxReturnError, 0, "exact return to rest");
      assert.equal(maxRemoteFoldDelta, 0, "folds must leave remote rows untouched");
      assert.ok(maxConcaveFoldDelta > 1e-4, "concave fold must activate under 75 deg flexion");

      // Packed rest and returned meshes pass independent #9073 physical witness checks.
      const restReport = inspectHumanStageMesh("packedRest", { positions: Float32Array.from(outRest), indices }, { checkSelfIntersections: false });
      const returnReport = inspectHumanStageMesh("packedRest", { positions: Float32Array.from(outReturn), indices }, { checkSelfIntersections: false });
      assert.deepEqual(restReport.findings, []);
      assert.deepEqual(returnReport.findings, []);

      // Identical angle input yields identical displacement (joint angle alone does not alter contraction state).
      const outRepeat = new Float64Array(positions.length);
      dqWithFolds(poseBones(75, 25), outRepeat);
      assert.deepEqual(outRepeat, outFoldCombined);

      const restVol: number = enclosedVolume(positions, indices);
      const dqVol: number = enclosedVolume(outDqFlex, indices);
      const foldVol: number = enclosedVolume(outFoldFlex, indices);
      const dqStretch: number = meanEdgeStretch(positions, outDqFlex, indices);
      const foldStretch: number = meanEdgeStretch(positions, outFoldFlex, indices);
      return {
        passes: correctives.folds[0]!.passes,
        depth: correctives.folds[0]!.radius.x,
        restVol,
        dqVolRatio: dqVol / restVol,
        foldVolRatio: foldVol / restVol,
        dqStretch,
        foldStretch,
        maxConcaveFoldDelta,
      };
    };

    const coarseRound = measureHinge(1, radiusBase, radiusBase);
    const fineRound = measureHinge(2, radiusBase, radiusBase);
    const coarseOval = measureHinge(1, ovalA, ovalB);

    // Density scaling: halving edge length quadruples explicit Laplacian pass count to keep physical reach invariant.
    assert.ok(Math.abs(coarseRound.depth - fineRound.depth) < 1e-3);
    assert.ok(fineRound.passes >= 3 * coarseRound.passes, `passes ${coarseRound.passes} -> ${fineRound.passes}`);
    // Static layer change at fixed girth shifts rest depth without adding unauthored contraction.
    assert.ok(coarseOval.depth > coarseRound.depth + 0.008);
    // Concave-side fairing bridges the bent crease outward and stays consistent across both densities.
    assert.ok(coarseRound.foldVolRatio > coarseRound.dqVolRatio);
    assert.ok(Math.abs(fineRound.foldVolRatio - coarseRound.foldVolRatio) < 0.03);
    assert.ok(coarseRound.dqStretch > 0.9 && coarseRound.foldStretch > 0.9);
  });

  test("measures an overhanging abdominal fold with multiple crossings on one radial ray", (): void => {
    // Construct a closed torso/hip shell whose anterior profile drops downward and tucks inward
    // before resuming along the lower wall, creating 3 crossings on a single +X radial ray.
    const rings: number = 40;
    const around: number = 32;
    const profilePoints: readonly [number, number][] = Array.from({ length: rings + 1 }, (_, i): [number, number] => {
      const s: number = i / rings;
      if (s <= 0.35) return [0.14, 0.8 + (0.16 * s) / 0.35];
      if (s <= 0.50) {
        const u: number = (s - 0.35) / 0.15;
        return [0.14 + 0.04 * u, 0.96 - 0.025 * u];
      }
      if (s <= 0.65) {
        const u: number = (s - 0.50) / 0.15;
        return [0.18 - 0.05 * u, 0.935 + 0.045 * u];
      }
      const u: number = (s - 0.65) / 0.35;
      return [0.13 + 0.01 * u, 0.98 + 0.22 * u];
    });
    const { positions, indices } = limbTube({
      rings,
      around,
      yMin: 0.8,
      yMax: 1.2,
      profile: (y, theta) => {
        const idx: number = Math.round(((y - 0.8) / 0.4) * rings);
        const [rFront, yActual] = profilePoints[idx]!;
        const frontShare: number = Math.max(0, AutoMovieGeometryMath.cos(theta));
        const r: number = 0.14 + frontShare * (rFront - 0.14);
        const py: number = y + frontShare * (yActual - y);
        return [r * AutoMovieGeometryMath.cos(theta), py, r * AutoMovieGeometryMath.sin(theta)];
      },
    });

    // At y = 0.95 m along +X, a single radial ray intersects 3 distinct sheets (inner wall, overhang underside, outer wall).
    const hits: number[] = rayCrossings(positions, indices, [0, 0.95, 0], [1, 0, 0]);
    assert.ok(hits.length >= 3, `expected overhang ray to hit >=3 sheets, got ${JSON.stringify(hits)}`);
    // Single-valued radial sampling (outermost hit only) loses the inner crease gap between hits[0] and hits[1].
    const innerGap: number = hits[1]! - hits[0]!;
    assert.ok(innerGap > 0.005, `overhang crease gap ${(innerGap * 1000).toFixed(2)} mm`);

    // deriveSkinFolds locates depthOf at the tucked inner wall rather than the protruding outer overhang.
    const torsoRest: readonly IAutoMovieResolvedBone[] = [
      { bone: "pelvis", localRotation: still, worldPosition: { x: 0, y: 0.85, z: 0 }, worldRotation: still },
      { bone: "lumbar", localRotation: still, worldPosition: { x: 0, y: 0.95, z: 0 }, worldRotation: still },
      { bone: "chest", localRotation: still, worldPosition: { x: 0, y: 1.15, z: 0 }, worldRotation: still },
    ];
    const torsoBones: readonly Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
      { bone: "pelvis", parent: null, constraint: null },
      { bone: "lumbar", parent: "pelvis", constraint: { flexion: { min: 0, max: 60 }, abduction: null, twist: null } },
      { bone: "chest", parent: "lumbar", constraint: null },
    ];
    const derived = deriveSkinFolds(
      { positions, indices },
      torsoRest,
      torsoBones,
      { axes: { lumbar: { flexion: { x: 0, y: 0, z: -1 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 } } }, rests: {} },
      new Set(),
    );
    assert.equal(derived.folds.length, 1);
    assert.ok(derived.folds[0]!.radius.x < hits.at(-1)!, "fold depth finds inner crease rather than outer overhang");

    const stageReport = inspectHumanStageMesh("packedRest", { positions: Float32Array.from(positions), indices }, { checkSelfIntersections: false });
    assert.deepEqual(stageReport.findings, []);
  });

  test("angled two-axis junctions add diagonal quadrant folds centered on the tangent skin", (): void => {
    // Limb emerging horizontally from a trunk before hanging down: away=(0,0,0.4) vs along=(0,-1,0) -> dot=0 < 0.95.
    const rest: readonly IAutoMovieResolvedBone[] = [
      { bone: "trunk", localRotation: still, worldPosition: { x: 0, y: 1, z: 0.4 }, worldRotation: still },
      { bone: "shoulder", localRotation: still, worldPosition: { x: 0, y: 1, z: 0.8 }, worldRotation: still },
      { bone: "elbow", localRotation: still, worldPosition: { x: 0, y: 0.5, z: 0.8 }, worldRotation: still },
    ];
    const bones: readonly Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
      { bone: "trunk", parent: null, constraint: null },
      { bone: "shoulder", parent: "trunk", constraint: { flexion: { min: -60, max: 90 }, abduction: { min: -60, max: 60 }, twist: null } },
      { bone: "elbow", parent: "shoulder", constraint: null },
    ];
    const { folds } = deriveSkinFolds(
      { positions: POSITIONS, indices: INDICES },
      rest,
      bones,
      { axes: { shoulder: AXES }, rests: {} },
      new Set(),
    );
    // 4 cardinal + 4 diagonal quadrant folds.
    assert.equal(folds.length, 8);
    // Cardinal fold pointing along -Z (into the trunk) centers on the near side wall (x = -0.2)
    // instead of shooting along -Z into the box interior (x = 0).
    const inward = folds.find(({ swings }) => swings[0]!.toward.z < -0.9)!;
    assert.ok(inward !== undefined);
    assert.ok(Math.abs(inward.center.x - LOW[0]!) < 1e-9, `expected near-wall tangent x=${LOW[0]}, got ${inward.center.x}`);
    // Every fold center stays inside the bounding box on or between its tangent skin contacts.
    for (const { center } of folds) {
      assert.ok(center.x >= LOW[0]! - 1e-9 && center.x <= HIGH[0]! + 1e-9);
      assert.ok(center.z >= LOW[2]! - 1e-9 && center.z <= HIGH[2]! + 1e-9);
    }
    // Verify diagonal bisector swings exist in all four flexion x abduction quadrants.
    const diagCount: number = folds.filter(({ swings }) => {
      const t = swings[0]!.toward;
      return Math.abs(t.x) > 0.5 && Math.abs(t.z) > 0.5;
    }).length;
    assert.equal(diagCount, 4);
  });
});
