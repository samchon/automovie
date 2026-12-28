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
});
