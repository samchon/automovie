import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";
import { humanHandForm } from "./humanHandForm";

describe("humanHandForm", () => {
  test("blends into the requested hand form during the hold and restores the beneath posture on release", () => {
    const held: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { leftIndexProximal: [30, 0, 0] },
      limbs: {},
    };
    const clock: IAutoMovieMotionClock = motionClock(4, [
      { name: "open", time: 0.5 },
      { name: "formed", time: 1 },
      { name: "release", time: 3 },
      { name: "released", time: 3.5 },
    ]);
    const formed: IAutoMovieMotionHumanPrimitive = humanHandForm(
      clock,
      "left",
      ["open", "formed"],
      ["release", "released"],
      "fist",
    );
    assert.equal(formed.start, 0.5);
    assert.equal(formed.end, 3.5);
    assert.ok(Math.abs(formed.write(held, 0.5).joints.leftIndexProximal![0] - 30) <= 1e-12);
    assert.ok(Math.abs(formed.write(held, 0.75).joints.leftIndexProximal![0] - 57.5) <= 1e-12);
    assert.ok(Math.abs(formed.write(held, 2).joints.leftIndexProximal![0] - 85) <= 1e-12);
    assert.ok(Math.abs(formed.write(held, 3.5).joints.leftIndexProximal![0] - 30) <= 1e-12);
  });
});
