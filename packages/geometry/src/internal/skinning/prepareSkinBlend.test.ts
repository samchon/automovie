import type { IAutoMovieMesh, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IJointTransform } from "./IJointTransform";
import { prepareSkinBlend } from "./prepareSkinBlend";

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
