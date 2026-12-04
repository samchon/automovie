import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { humanHandForm } from "../../internal/hand-kinematics/humanHandForm";
import { motionClock } from "../../internal/phase-clock/motionClock";

test(
  "writes the requested hand form during the hold and releases to the original posture",
  () => {
    const HELD: IAutoMovieMotionHumanPosture = {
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
    assert.ok(
      formed.start === 0.5 &&
      formed.end === 3.5 &&
      nclose(
        formed.write(HELD, 2).joints.leftIndexProximal![0],
        85,
        1e-12,
      ) &&
      nclose(formed.write(HELD, 3.5).joints.leftIndexProximal![0], 30, 1e-12),
      "formed on a clock",
    );
  },
);
