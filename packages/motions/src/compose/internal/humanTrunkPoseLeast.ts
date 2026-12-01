import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IHumanTrunkPoseWrist } from "./IHumanTrunkPoseWrist";
import { humanTrunkPoseHingeWithin } from "./humanTrunkPoseHingeWithin";

/*
 * The least hinge that brings every asked wrist within its arm.
 *
 * The angle is found in closed form: a shoulder turned by `θ` about the hip
 * axis lies `|s|² + |d|² - 2 (A cos θ + B sin θ + C)` squared from a wrist,
 * where `s` and `d` run from the axis to the shoulder and to the wrist, `C`
 * is the part along the axis and `A`, `B` are `d` read along the shoulder's
 * offset across the axis and along that offset turned a right angle forward.
 * Each wrist is reached on one interval of `θ`, and the hinge is the least
 * angle in all of them, at most the hip flexion the legs leave (`hipRoom`).
 * Parameter context: The action's context; its entry posture is hinged.
 * Parameter wrists: The wrists asked, each with its arm and attitude.
 * Returns: The hinge, degrees.
 * When no hinge within the hip's remaining flexion
 * reaches every wrist.
 */
export function humanTrunkPoseLeast(
  context: IAutoMovieMotionHumanActionContext<object>,
  wrists: readonly IHumanTrunkPoseWrist[],
): number {
  return humanTrunkPoseHingeWithin(
    context.body,
    context.entry.posture,
    wrists,
    context.subject,
    "prop",
  );
}
