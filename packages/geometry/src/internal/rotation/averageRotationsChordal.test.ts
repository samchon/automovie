import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { averageRotationsChordal } from "./averageRotationsChordal";
import { axisAngle } from "./quaternion/axisAngle";
import { relativeQuaternionAngle } from "./relativeQuaternionAngle";

describe("averageRotationsChordal", (): void => {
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
});
