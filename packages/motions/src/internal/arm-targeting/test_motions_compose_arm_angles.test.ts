import type {
  IAutoMovieMotionHumanArmAngles,
  IAutoMoviePose,
} from "@automovie/interface";
import { AutoMovieMotionHumanReach } from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { joint } from "../../../../../test/src/features/internal/joint";
import { makePose } from "../../../../../test/src/features/internal/makePose";

export function test_motions_compose_arm_angles(): void {
  const pose: IAutoMoviePose = makePose([
    joint("leftUpperArm", { flexion: 30, abduction: 10, twist: 5 }),
    joint("leftLowerArm", { flexion: 90 }),
    joint("leftLowerArm", { flexion: 10 }),
    joint("leftHand", { flexion: 20, abduction: -5 }),
    joint("leftIndexProximal", { flexion: 15 }),
    joint("rightIndexProximal", { flexion: 40 }),
    joint("rightUpperArm", { abduction: 60 }),
  ]);

  // 1. The left arm.
  assert.deepEqual(
    AutoMovieMotionHumanReach.prepareAngles("left")(pose),
    {
    upper: [30, 10, 5],
    lower: [90, 0, 0],
    hand: [20, -5, 0],
    fingers: { leftIndexProximal: [15, 0, 0] },
} satisfies IAutoMovieMotionHumanArmAngles.IAngles,
    "the left arm's angles",
  );

  // 2. The right arm.
  assert.deepEqual(
    AutoMovieMotionHumanReach.prepareAngles("right")(pose),
    {
    upper: [0, 60, 0],
    lower: [0, 0, 0],
    hand: [0, 0, 0],
    fingers: { rightIndexProximal: [40, 0, 0] },
} satisfies IAutoMovieMotionHumanArmAngles.IAngles,
    "the right arm's angles",
  );
}
