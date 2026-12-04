import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { humanHandShape } from "../../internal/hand-kinematics/humanHandShape";

test(
  "interpolates from the posture?s held finger and clamps the hand writer?s weight",
  () => {
    const HELD: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { leftIndexProximal: [30, 0, 0] },
      limbs: {},
    };

    const primitive: IAutoMovieMotionHumanPrimitive =
      humanHandShape({
        side: "left",
        shape: "fist",
        start: 0,
        end: 1,
        weight: (seconds: number): number => seconds,
      });
    assert.ok(
      primitive.channels.length === 1 &&
      primitive.channels[0] === "leftHand" &&
      nclose(
        primitive.write(HELD, 0.5).joints.leftIndexProximal![0],
        30 + (85 - 30) / 2,
        1e-12,
      ) &&
      primitive.write(HELD, 2).joints.leftIndexProximal![0] === 85,
      "the primitive",
    );
  },
);
