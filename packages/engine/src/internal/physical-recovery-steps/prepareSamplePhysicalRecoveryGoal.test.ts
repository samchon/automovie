import type { IAutoMovieSamplePhysicalRecoveryGoal } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSamplePhysicalRecoveryGoal } from "./prepareSamplePhysicalRecoveryGoal";

const T = 0.3;
const DX = 0.3;
const DZ = 0.1;
const HEIGHT = 0.05;

/** The centred difference's own second-order error over its step. */
const DIFFERENCE = 1e-4;

describe("prepareSamplePhysicalRecoveryGoal", () => {
  it("feeds forward the acceleration of its own sampled velocity", () => {
    const h = 1e-6;
    for (const progress of [0.15, 0.4, 0.5, 0.7, 0.9]) {
      const t = progress * T;
      const a = sample(t).acceleration;
      const before = sample(t - h).velocity;
      const after = sample(t + h).velocity;
      for (const axis of ["x", "y", "z"] as const) {
        const expected = (after[axis] - before[axis]) / (2 * h);
        assert.ok(
          Math.abs(a[axis] - expected) <= DIFFERENCE * Math.max(1, Math.abs(expected)),
          `${progress} ${axis}: ${a[axis]} vs ${expected}`,
        );
      }
    }
  });

  it("peaks the minimum-jerk transfer at 10√3/3 · d / T²", () => {
    // Flash and Hogan 1985: the quintic's acceleration peaks at progress
    // 1/2 - √3/6 with magnitude 10√3/3 · d / T².
    const a = sample((0.5 - Math.sqrt(3) / 6) * T).acceleration;
    const expected = ((10 * Math.sqrt(3)) / 3) * Math.hypot(DX, DZ) / (T * T);
    const actual = Math.hypot(a.x, a.z);
    assert.ok(Math.abs(actual - expected) <= 1e-9 * expected, `${actual} vs ${expected}`);
  });

  it("lifts the clearance h · 16(p(1 - p))² from and to rest", () => {
    // d²/dp² of 16 p²(1 - p)² is 16(2 - 12p + 12p²): 32 at lift-off and -16
    // at mid-swing, divided by T².
    for (const seconds of [1e-6, T - 1e-6]) assert.ok(Math.abs(sample(seconds).velocity.y) < DIFFERENCE);
    const middle = sample(T / 2).acceleration.y;
    assert.ok(Math.abs(middle + (16 * HEIGHT) / (T * T)) < 1e-9, `${middle}`);
    const start = sample(1e-9).acceleration.y;
    const peak = (32 * HEIGHT) / (T * T);
    assert.ok(Math.abs(start - peak) <= 1e-6 * peak, `${start} vs ${peak}`);
  });

  it("is still before and after the swing", () => {
    for (const seconds of [-0.1, T + 0.1]) assert.deepEqual(sample(seconds).acceleration, { x: 0, y: 0, z: 0 });
  });
});

function sample(seconds: number): IAutoMovieSamplePhysicalRecoveryGoal.IResult {
  return prepareSamplePhysicalRecoveryGoal({
    swing: {
      bone: "foot",
      kind: "swing",
      start: 0,
      end: T,
      from: { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 },
      to: { point: [DX, DZ], yaw: 0, pitch: 0, clearance: 0 },
    },
    height: HEIGHT,
  })({ point: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, time: seconds });
}
