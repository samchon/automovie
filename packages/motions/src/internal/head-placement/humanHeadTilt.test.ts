import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionClock, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";
import { humanHeadTilt } from "./humanHeadTilt";

const REST: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

describe("humanHeadTilt", () => {
  test("pulses combined neck and head lateral flexion to the requested degrees over the hold and returns to zero", () => {
    const clock: IAutoMovieMotionClock = motionClock(4, [
      { name: "riseStart", time: 0.5 },
      { name: "risen", time: 1.0 },
      { name: "fallStart", time: 2.5 },
      { name: "fallen", time: 3.0 },
    ]);
    const primitive = humanHeadTilt(
      clock,
      ["riseStart", "risen"],
      ["fallStart", "fallen"],
      18,
    );

    function combinedRoll(t: number): number {
      const written = primitive.write(REST, t);
      return (written.joints.neck?.[1] ?? 0) + (written.joints.head?.[1] ?? 0);
    }

    assert.equal(primitive.start, 0.5);
    assert.equal(primitive.end, 3.0);
    assert.ok(Math.abs(combinedRoll(0.5)) <= 1e-12);
    assert.ok(Math.abs(combinedRoll(0.75) - 9) <= 1e-9);
    assert.ok(Math.abs(combinedRoll(1.75) - 18) <= 1e-9);
    assert.ok(Math.abs(combinedRoll(2.75) - 9) <= 1e-9);
    assert.ok(Math.abs(combinedRoll(3.0)) <= 1e-12);
  });
});
