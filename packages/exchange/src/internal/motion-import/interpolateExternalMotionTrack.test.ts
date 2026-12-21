import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { highPassBoxcarDifference } from "./highPassBoxcarDifference";
import { interpolateExternalMotionTrack } from "./interpolateExternalMotionTrack";
import { intersectTemporalValidityMask } from "./intersectTemporalValidityMask";

test("interpolateExternalMotionTrack fills interior gaps via SLERP + linear translation and holds endpoints", (): void => {
  const q0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
  const q90: IAutoMovieQuaternion = {
    x: 0,
    y: Math.SQRT1_2,
    z: 0,
    w: Math.SQRT1_2,
  };
  const dummyQ: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
  const dummyT: IAutoMovieVector3 = { x: 99, y: 99, z: 99 };

  const filled = interpolateExternalMotionTrack({
    rotations: [dummyQ, q0, dummyQ, q90, dummyQ],
    translations: [
      dummyT,
      { x: 0, y: 1, z: 2 },
      dummyT,
      { x: 2, y: 3, z: 6 },
      dummyT,
    ],
    validMask: [false, true, false, true, false],
  });

  // Leading and trailing gaps hold endpoint poses.
  assert.deepEqual(filled.translations[0], { x: 0, y: 1, z: 2 });
  assert.deepEqual(filled.translations[4], { x: 2, y: 3, z: 6 });
  assert.ok(AutoMovieGeometryQuaternion.angle(filled.rotations[0]!, q0) < 1e-12);
  assert.ok(AutoMovieGeometryQuaternion.angle(filled.rotations[4]!, q90) < 1e-12);

  // Midpoint frame 2 is exact linear translation midpoint and 45-degree SLERP midpoint.
  assert.deepEqual(filled.translations[2], { x: 1, y: 2, z: 4 });
  const expectedMid: IAutoMovieQuaternion = {
    x: 0,
    y: Math.sin(Math.PI / 8),
    z: 0,
    w: Math.cos(Math.PI / 8),
  };
  assert.ok(
    AutoMovieGeometryQuaternion.angle(filled.rotations[2]!, expectedMid) < 1e-12,
  );
});

test("interpolateExternalMotionTrack falls back to identity/zero when zero frames are valid", (): void => {
  const filled = interpolateExternalMotionTrack({
    rotations: [{ x: 1, y: 0, z: 0, w: 0 }, { x: 0, y: 1, z: 0, w: 0 }],
    translations: [{ x: 5, y: 6, z: 7 }, { x: 8, y: 9, z: 10 }],
    validMask: [false, false],
  });
  for (let i: number = 0; i < 2; ++i) {
    assert.deepEqual(filled.rotations[i], { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(filled.translations[i], { x: 0, y: 0, z: 0 });
  }
});

test("intersectTemporalValidityMask intersects k consecutive frames", (): void => {
  const mask: boolean[] = [true, true, false, true, true, true];
  assert.deepEqual(intersectTemporalValidityMask(mask, 1), [
    true,
    false,
    false,
    true,
    true,
  ]);
  assert.deepEqual(intersectTemporalValidityMask(mask, 2), [
    false,
    false,
    false,
    true,
  ]);
});

test("highPassBoxcarDifference eliminates constant velocity and isolates alternating jitter", (): void => {
  // Constant velocity ramp: first differences are all 2 -> high-pass residual is identically 0.
  const ramp: number[] = [0, 2, 4, 6, 8, 10];
  const rampResidual: number[] = highPassBoxcarDifference(ramp, 1, 3);
  for (const r of rampResidual) assert.ok(Math.abs(r) < 1e-12);

  // Alternating jitter has nonzero high-pass energy.
  const jitter: number[] = [0, 1, 0, 1, 0, 1];
  const jitterResidual: number[] = highPassBoxcarDifference(jitter, 1, 3);
  assert.ok(jitterResidual.some((v: number): boolean => Math.abs(v) > 0.5));
});
