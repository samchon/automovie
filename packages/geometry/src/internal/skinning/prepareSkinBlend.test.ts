import type { IAutoMovieMesh, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IJointTransform } from "./IJointTransform";
import { prepareSkinBlend } from "./prepareSkinBlend";
import { AutoMovieGeometrySkinning } from "../../skinning/AutoMovieGeometrySkinning";

/** A joint that turns by a rotation and then shifts, as a unit dual quaternion `r + (t / 2) r`. */
function joint(rotation: IAutoMovieQuaternion, translation: IAutoMovieVector3): IJointTransform {
  const { x, y, z, w }: IAutoMovieQuaternion = rotation;
  const { x: a, y: b, z: c }: IAutoMovieVector3 = translation;
  return {
    rotation,
    translation,
    dual: {
      x: 0.5 * (a * w + b * z - c * y),
      y: 0.5 * (b * w + c * x - a * z),
      z: 0.5 * (c * w + a * y - b * x),
      w: -0.5 * (a * x + b * y + c * z),
    },
  };
}

const HALF: number = Math.sqrt(3) / 2;

/** A quarter turn about +Z under both signs, and three turns by thirds of a circle, whose quaternions add up to zero. */
const JOINTS: readonly IJointTransform[] = [
  joint({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, { x: 10, y: 0, z: 0 }),
  joint({ x: 0, y: 0, z: -Math.SQRT1_2, w: -Math.SQRT1_2 }, { x: 0, y: 10, z: 0 }),
  joint({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 10 }),
  joint({ x: 0, y: 0, z: HALF, w: -0.5 }, { x: 5, y: 0, z: 0 }),
  joint({ x: 0, y: 0, z: -HALF, w: -0.5 }, { x: 0, y: 5, z: 0 }),
];

test("corrective offsets are asked for the read vertices and only a whole read keeps them for the pose", (): void => {
  const mesh: IAutoMovieMesh = {
    positions: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    normals: null, uvs: null, indices: null,
    skin: {
      influences: 1, joints: ["joint"], boneIndices: [0, 0, 0], weights: [1, 1, 1],
      correctives: { moved: [], folds: [] },
    },
  };
  const asked: (readonly number[] | undefined)[] = [];
  const identity: readonly IJointTransform[] = [joint({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 })];
  const read = prepareSkinBlend(mesh, [], () => (_posed, _transforms, requested) => {
    asked.push(requested === undefined ? undefined : Array.from(requested));
    return Float64Array.of(1, 1, 1, 2, 2, 2, 3, 3, 3);
  }, () => identity)([]);
  const out: Float64Array = new Float64Array(9);
  read(Int32Array.of(2), undefined, out);
  assert.deepEqual([...out.subarray(6)], [3, 3, 4]);
  read(Int32Array.of(0), undefined, out);
  read(undefined, undefined, out);
  read(undefined, undefined, out);
  read(Int32Array.of(1), undefined, out);
  // The whole read's offsets serve every later read of the pose.
  assert.deepEqual(asked, [[2], [0], undefined]);
  assert.deepEqual([...out], [2, 1, 1, 2, 3, 2, 3, 3, 4]);
});

test("sparse morph deformation after a weight edit matches a fresh full calculation and restores on undo", (): void => {
  const identity: readonly IJointTransform[] = [
    joint({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 }),
    joint({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 0 }),
  ];
  const positions: number[] = Array.from({ length: 6 }, (_, v): number[] => [v, v + 1, v + 2]).flat();
  const denseA: number[] = new Array<number>(positions.length).fill(0);
  denseA[3 * 1 + 1] = 0.25;
  denseA[3 * 4 + 1] = -0.5;
  denseA[3 * 4 + 2] = 0.125;
  const denseB: number[] = new Array<number>(positions.length).fill(0);
  denseB[3 * 1 + 2] = 0.25;
  denseB[3 * 2 + 0] = 0.5;
  const sparseA = { name: "A", indices: [1, 4], positions: [0, 0.25, 0, 0, -0.5, 0.125], normals: null };
  const sparseB = { name: "B", indices: [1, 2], positions: [0, 0, 0.25, 0.5, 0, 0], normals: null };
  for (const encoding of ["dense", "sparse"] as const) {
    const mesh: IAutoMovieMesh = {
      positions,
      normals: null, uvs: null, indices: null,
      skin: {
        influences: 2, joints: ["a", "b"],
        boneIndices: Array.from({ length: 6 }, (_, v): number[] => [v % 2, (v + 1) % 2]).flat(),
        weights: Array.from({ length: 6 }, (): number[] => [0.25, 0.75]).flat(),
      },
      targets: encoding === "dense"
        ? [{ name: "A", positions: denseA, normals: null }, { name: "B", positions: denseB, normals: null }]
        : [sparseA, sparseB],
    };
    const evaluate = prepareSkinBlend(mesh, [], undefined, () => identity)([]);
    const freshFull = (weights: readonly number[]): Float64Array => {
      const reader = prepareSkinBlend(mesh, [], undefined, () => identity)([]);
      const out = new Float64Array(positions.length);
      reader(undefined, undefined, out, weights);
      return out;
    };
    const analytic = (weights: readonly [number, number]): Float64Array => {
      const out = Float64Array.from(positions);
      out[3 * 1 + 1] += weights[0] * 0.25;
      out[3 * 1 + 2] += weights[1] * 0.25;
      out[3 * 2 + 0] += weights[1] * 0.5;
      out[3 * 4 + 1] += weights[0] * -0.5;
      out[3 * 4 + 2] += weights[0] * 0.125;
      return out;
    };
    const fullA = new Float64Array(positions.length);
    evaluate(undefined, undefined, fullA, [0.5, -0.25]);
    assert.deepEqual(fullA, freshFull([0.5, -0.25]), "initial full read");
    assert.deepEqual(fullA, analytic([0.5, -0.25]), "analytic initial coordinates");
    const subset = Int32Array.of(1, 4);
    const sparseOut = new Float64Array(positions.length);
    sparseOut.fill(42);
    evaluate(subset, undefined, sparseOut, [-1, 0.75]);
    const expected = analytic([-1, 0.75]);
    assert.deepEqual(expected, freshFull([-1, 0.75]), "fresh full matches analytic");
    for (let v = 0; v < 6; ++v)
      for (let k = 0; k < 3; ++k) {
        const at = 3 * v + k;
        if (v === 1 || v === 4) assert.ok(Object.is(sparseOut[at], expected[at]), `sparse vertex ${v} axis ${k}`);
        else assert.equal(sparseOut[at], 42, `untouched vertex ${v} axis ${k}`);
      }
    // Vertex 2 is changed by target B but unselected; an immediate full read at the same weights restores it.
    assert.equal(sparseOut[3 * 2 + 0], 42, "changed unselected vertex remains sentinel");
    evaluate(undefined, undefined, sparseOut, [-1, 0.75]);
    assert.deepEqual(sparseOut, expected, "full read immediately after subset");
    assert.equal(sparseOut[3 * 2 + 0], 2 + 0.75 * 0.5);
    // Zero-weight transitions return rest, then individual target deltas.
    evaluate(undefined, undefined, sparseOut, [0, 0]);
    assert.deepEqual(sparseOut, Float64Array.from(positions), "zero weight");
    evaluate(undefined, undefined, sparseOut, [0, 1]);
    assert.equal(sparseOut[3 * 1 + 1], positions[3 * 1 + 1]!);
    assert.equal(sparseOut[3 * 1 + 2], positions[3 * 1 + 2]! + 0.25);
    assert.equal(sparseOut[3 * 2 + 0], positions[3 * 2 + 0]! + 0.5);
    // An empty read leaves the output untouched, and a failed read throws without writing.
    sparseOut.fill(7);
    evaluate(Int32Array.of(), undefined, sparseOut, [0.5, -0.25]);
    assert.ok(sparseOut.every((value) => value === 7), "empty read");
    const sentinel = new Float64Array(positions.length).fill(9);
    assert.throws(() => {
      const failing = prepareSkinBlend(mesh, [], undefined, undefined)([]);
      failing(undefined, undefined, sentinel, [0.5, -0.25]);
    }, /missing from the rest bones/);
    assert.ok(sentinel.every((value) => value === 9), "failed read");
    // Full restoration and undo match the fresh calculations.
    evaluate(undefined, undefined, sparseOut, [-1, 0.75]);
    assert.deepEqual(sparseOut, expected, "restored full");
    evaluate(undefined, undefined, sparseOut, [0.5, -0.25]);
    assert.deepEqual(sparseOut, fullA, "undo");
  }
});

test("a vertex whose dual quaternions cancel follows its joint with the greatest weight, the first one on a tie", (): void => {
  const third: number = 1 / 3;
  const rows: readonly { joints: number[]; weights: number[]; leads: number }[] = [
    { joints: [0, 1, 0], weights: [0.5, 0.5, 0], leads: 0 },
    { joints: [1, 0, 0], weights: [0.5, 0.5, 0], leads: 1 },
    { joints: [0, 0, 1], weights: [0.25, 0.25, 0.5], leads: 1 },
    { joints: [2, 3, 4], weights: [third, third, third], leads: 2 },
    { joints: [3, 2, 4], weights: [third, third, third], leads: 3 },
  ];
  const mesh: IAutoMovieMesh = {
    positions: rows.flatMap((): number[] => [1, 2, 3]),
    normals: null, uvs: null, indices: null,
    skin: {
      method: "dual-quaternion", influences: 3, joints: JOINTS.map((_, i): string => `joint-${i}`),
      boneIndices: rows.flatMap(({ joints }): number[] => joints),
      weights: rows.flatMap(({ weights }): number[] => weights),
    },
  };
  // Where each joint alone takes the point (1, 2, 3).
  const places: readonly (readonly number[])[] = [
    [8, 1, 3], [-2, 11, 3], [1, 2, 13], [4.5 + 2 * HALF, -1 - HALF, 3],
  ];
  const read = prepareSkinBlend(mesh, [], undefined, () => JOINTS)([]);
  const alone: Float64Array = new Float64Array(3 * rows.length);
  read(undefined, undefined, alone);
  const points: Float64Array = new Float64Array(3 * rows.length);
  const matrices: Float64Array = new Float64Array(9 * rows.length);
  read(undefined, matrices, points);
  for (const [v, { leads }] of rows.entries()) {
    const { x, y, z } = JOINTS[leads]!.translation;
    for (const axis of [0, 1, 2]) {
      const expected: number = places[leads]![axis]!;
      for (const out of [alone, points])
        assert.ok(Math.abs(out[3 * v + axis]! - expected) < 1e-12, `vertex ${v}, axis ${axis}: ${out[3 * v + axis]}`);
      const row: Float64Array = matrices.subarray(9 * v + 3 * axis, 9 * v + 3 * axis + 3);
      const turned: number = row[0]! * 1 + row[1]! * 2 + row[2]! * 3;
      assert.ok(Math.abs(turned + [x, y, z][axis]! - expected) < 1e-12, `vertex ${v}, row ${axis}`);
    }
  }
});

test("the public skin writer restores full and sparse morph deformation under identity bones", (): void => {
  const rest = [
    { bone: "a", localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 } },
    { bone: "b", localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 } },
  ];
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 1, 1],
    normals: null, uvs: null, indices: null,
    skin: { influences: 2, joints: ["a", "b"], boneIndices: [0, 1, 0, 1], weights: [0.5, 0.5, 0.5, 0.5] },
    targets: [{ name: "lift", indices: [1], positions: [0, 0.5, 0], normals: null }],
  };
  const write = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, rest);
  const out = new Float64Array(6);
  write(rest, out, [1]);
  assert.deepEqual([...out], [0, 0, 0, 1, 1.5, 1]);
  out.fill(42);
  write(rest, out, [1], Int32Array.of(1));
  assert.deepEqual([...out], [42, 42, 42, 1, 1.5, 1]);
  // Failure and recovery on the same public writer: a missing posed bone throws before writing.
  const sentinel = new Float64Array(6).fill(9);
  assert.throws(() => write(rest.slice(0, 1), sentinel, [1]), /missing from the rest bones|missing/u);
  assert.ok(sentinel.every((value) => value === 9), "public writer failure leaves output untouched");
  write(rest, out, [0]);
  assert.deepEqual([...out], [0, 0, 0, 1, 1, 1]);
});
