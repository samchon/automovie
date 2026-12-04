import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { humanJointsAdd } from "./humanJointsAdd";
import { humanJointsPulse } from "../authored-joint-motion/humanJointsPulse";
import { motionClock } from "../phase-clock/motionClock";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../../test/src/features/internal/throwsError";

export function test_motions_compose_joints(): void {
  scenario_test_motions_compose_joints_add();
  scenario_test_motions_compose_joints_pulse();
}

/**
 * A joint writer adds clinical angles on its reserved bones.
 *
 * Scenarios:
 *
 * 1. Write a different delta on each axis and start an absent neck at zero.
 * 2. An unreserved spine write fails. The held posture remains available.
 */
function scenario_test_motions_compose_joints_add(): void {
  const pose: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { head: [10, 3, -4], spine: [1, 2, 3] },
    limbs: {},
  };
  const part: IAutoMovieMotionHumanPrimitive = humanJointsAdd({
    channels: ["head"],
    start: 0,
    end: 1,
    delta: (seconds: number) =>
      seconds === 0
        ? { head: [-3, 4, 1], neck: [1, -2, 3] }
        : { spine: [1, 0, 0] },
  });
  assert.deepEqual(
    part.write(pose, 0).joints,
    { head: [7, 7, -3], neck: [1, -2, 3], spine: [1, 2, 3] },
    "held, absent and untouched clinical angles",
  );
  assert.ok(throwsError(() => part.write(pose, 1)), "spine belongs to the trunk");
  assert.deepEqual(pose.joints.head, [10, 3, -4], "entry remains reusable");
}

/**
 * Observe a joint pulse over its rise, hold and release from an asymmetric held
 * posture.
 *
 * Scenarios:
 *
 * 1. Sample signed excursion and the neutral endpoints on the authored clock.
 * 2. Check the other two axes and the supporting root at each sample.
 */
function scenario_test_motions_compose_joints_pulse(): void {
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
        assert.ok(nclose(pose.joints[joint]![axis], expected), joint + " angle at " + seconds);
      }
    }
  }
}
