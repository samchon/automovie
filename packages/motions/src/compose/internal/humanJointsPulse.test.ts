import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { humanJointsPulse } from "../../internal/authored-joint-motion/humanJointsPulse";
import { motionClock } from "../../internal/phase-clock/motionClock";

test(
  "applies a signed excursion only on the owned axis while the pulse rises and releases",
  () => {
    const clock: IAutoMovieMotionClock = motionClock(1, [
      { name: "apex", time: 0.25 },
      { name: "release", time: 0.75 },
    ]);
    const entry: IAutoMovieMotionHumanPosture = {
      root: { x: 2, y: 0, z: -1 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { head: [3, 5, -2], neck: [1, -4, 2] },
      limbs: {},
    };
    const primitive: IAutoMovieMotionHumanPrimitive =
      humanJointsPulse(clock, ["start", "apex"], ["release", "end"], {
        head: [0, 20, 0],
      });
    for (const [seconds, excursion] of [
      [0, 0],
      [0.125, 10],
      [0.25, 20],
      [0.75, 20],
      [0.875, 10],
      [1, 0],
    ] as const) {
      const pose: IAutoMovieMotionHumanPosture = primitive.write(entry, seconds);
      assert.deepEqual(pose.root, entry.root, "supporting root");
      for (const axis of [0, 1, 2] as const) {
        for (const joint of ["neck", "head"] as const) {
          const expected: number =
            entry.joints[joint]![axis] +
            (axis === 1 ? (joint === "head" ? excursion : 0) : 0);
          assert.ok(
            nclose(pose.joints[joint]![axis], expected),
            joint + " angle at " + seconds,
          );
        }
      }
    }
  },
);
