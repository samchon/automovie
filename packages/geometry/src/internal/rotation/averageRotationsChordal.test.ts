import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { averageRotationsChordal } from "./averageRotationsChordal";
import { axisAngle } from "./quaternion/axisAngle";
import { multiply } from "./quaternion/multiply";
import { relativeQuaternionAngle } from "./relativeQuaternionAngle";

describe("averageRotationsChordal", (): void => {
  test("normalizes each active rotation once even when exact cancellation decides the mean", () => {
    for (const n of [8, 16]) {
      let reads: number = 0;
      const rotations: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(n);
      for (let i: number = 0; i < n; ++i) {
        const q = { x: +(i % 4 === 0), y: +(i % 4 === 1), z: +(i % 4 === 2), w: +(i % 4 === 3) };
        Object.defineProperty(rotations, i, {
          get(): IAutoMovieQuaternion { ++reads; return q; },
        });
      }
      assert.equal(averageRotationsChordal(rotations), null);
      assert.equal(reads, n);
      reads = 0;
      const weights: number[] = new Array<number>(n).fill(0);
      weights[3] = 1;
      assert.equal(averageRotationsChordal(rotations, weights)?.w, 1);
      assert.equal(reads, 1);
    }
  });

  test("is invariant to uniform weight rescaling across 2^-30 and 2^-600", (): void => {
    const q1: IAutoMovieQuaternion = axisAngle({ x: 0, y: 0, z: 1 }, 20);
    const q2: IAutoMovieQuaternion = axisAngle({ x: 0, y: 0, z: 1 }, 80);
    const q3: IAutoMovieQuaternion = axisAngle({ x: 1, y: 0, z: 0 }, 35);
    const rotations: readonly IAutoMovieQuaternion[] = [q1, q2, q3];
    const baseWeights: readonly number[] = [1, 2, 1.5];
    const ref: IAutoMovieQuaternion | null = averageRotationsChordal(rotations, baseWeights);
    assert.ok(ref !== null);

    for (const scale of [powerOfTwo(-30), powerOfTwo(-600), powerOfTwo(600)]) {
      const scaled: IAutoMovieQuaternion | null = averageRotationsChordal(
        rotations,
        baseWeights.map((w) => w * scale),
      );
      assert.ok(scaled !== null, `scale ${scale} returned null`);
      const diff: number = relativeQuaternionAngle(-ref.x, -ref.y, -ref.z, ref.w, scaled);
      assert.ok(diff <= 1e-12, `scale ${scale} angle error ${diff} rad`);
    }
  });

  test("returns null for an exactly ambiguous zero-sum mean regardless of weight ratios, order or scale", (): void => {
    const halfX: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
    const halfY: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
    const halfZ: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
    const id: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    // 9 * diag(1,-1,-1) + 9 * diag(-1,1,-1) + 9 * diag(-1,-1,1) + 9 * I = 0 exactly.
    const rots: readonly IAutoMovieQuaternion[] = [
      halfX, halfY, halfZ,
      id, id, id, id, id, id, id, id, id,
    ];
    const wts: readonly number[] = [9, 9, 9, 1, 1, 1, 1, 1, 1, 1, 1, 1];
    for (const scale of [1, powerOfTwo(-30), powerOfTwo(-600), powerOfTwo(600)]) {
      assert.equal(
        averageRotationsChordal(rots, wts.map((w) => w * scale)),
        null,
        `expected null for zero-sum scale ${scale}`,
      );
      assert.equal(
        averageRotationsChordal([...rots].reverse(), [...wts].reverse().map((w) => w * scale)),
        null,
        `expected null for reversed zero-sum scale ${scale}`,
      );
    }
    // Positive control: perturbing one identity weight slightly resolves uniquely to identity.
    const perturbed = averageRotationsChordal(rots, [9, 9, 9, 1.01, 1, 1, 1, 1, 1, 1, 1, 1]);
    assert.ok(perturbed !== null);
    assert.ok(relativeQuaternionAngle(0, 0, 0, 1, perturbed) <= 1e-12);
  });

  test("conjugates the chordal mean and chooses the half turn along the summed axes", (): void => {
    const rawQ: IAutoMovieQuaternion = axisAngle({ x: 1, y: 2, z: -1 }, 37);
    const qNorm: number = Math.hypot(rawQ.x, rawQ.y, rawQ.z, rawQ.w);
    const q: IAutoMovieQuaternion = { x: rawQ.x / qNorm, y: rawQ.y / qNorm, z: rawQ.z / qNorm, w: rawQ.w / qNorm };
    const inverse: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: q.w };
    const rotate = (r: IAutoMovieQuaternion): IAutoMovieQuaternion => multiply(multiply(q, r), inverse);
    const base: readonly IAutoMovieQuaternion[] = [
      axisAngle({ x: 0, y: 0, z: 1 }, 20),
      axisAngle({ x: 1, y: 0, z: 0 }, 55),
      axisAngle({ x: 0, y: 1, z: 0 }, 80),
    ];
    const weights: readonly number[] = [1, 2, 1.5];
    const mean = averageRotationsChordal(base, weights);
    const conjugated = averageRotationsChordal(base.map(rotate), weights);
    assert.ok(mean !== null && conjugated !== null);
    const expected = rotate(mean!);
    const error: number = relativeQuaternionAngle(-expected.x, -expected.y, -expected.z, expected.w, conjugated!);
    assert.ok(error <= 1e-12, `conjugation angle error ${error}`);
    // Two rotations either side of a half turn about Z average to that half turn, with scalar part zero.
    const half = averageRotationsChordal([
      axisAngle({ x: 0, y: 0, z: 1 }, 170),
      axisAngle({ x: 0, y: 0, z: 1 }, 190),
    ], [1, 1]);
    assert.ok(half !== null);
    assert.ok(Math.abs(half!.w) <= 1e-12, `half turn w ${half!.w}`);
    assert.ok(relativeQuaternionAngle(-half!.x, -half!.y, -half!.z, half!.w, axisAngle({ x: 0, y: 0, z: 1 }, 180)) <= 1e-12);
  });

  test("uses exact summation fallback so lost small addends return null and tiny unique surplus returns identity", (): void => {
    const halfX: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
    const halfY: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
    const halfZ: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
    const id: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

    // 1. Exact zero sum with 2048 small triples of weight 2^-54 cancelling identity weight 1 + 2^-43.
    const rotsZero: IAutoMovieQuaternion[] = [halfX, halfY, halfZ];
    const wtsZero: number[] = [1, 1, 1];
    const tinyW: number = powerOfTwo(-54);
    for (let i: number = 0; i < 2048; ++i) {
      rotsZero.push(halfX, halfY, halfZ);
      wtsZero.push(tinyW, tinyW, tinyW);
    }
    rotsZero.push(id);
    wtsZero.push(1 + powerOfTwo(-43));
    assert.equal(averageRotationsChordal(rotsZero, wtsZero), null);
    assert.equal(averageRotationsChordal([...rotsZero].reverse(), [...wtsZero].reverse()), null);

    // 2. Genuine positive multiple 2^-45 * I must resolve uniquely to identity, not null.
    const rotsUnique: readonly IAutoMovieQuaternion[] = [halfX, halfY, halfZ, id];
    const wtsUnique: readonly number[] = [1, 1, 1, 1 + powerOfTwo(-45)];
    const got = averageRotationsChordal(rotsUnique, wtsUnique);
    assert.ok(got !== null, "expected unique identity mean for 2^-45 * I");
    assert.ok(relativeQuaternionAngle(0, 0, 0, 1, got) <= 1e-12);
  });
});
