import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { displayedFrame } from "./read-floor-entry-posture/displayedFrame";

/**
 * The posture the entry displays, written by its joint angles alone: its
 * root, its heading read off the root's rotation and every joint's clinical
 * angles, so it resolves to the displayed pose itself.
 * Parameter context: The action's context.
 * Returns: The posture, with no limb goal.
 */
export function readFloorEntryPosture(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
): IAutoMovieMotionHumanPosture {
  const pose: IAutoMoviePose = context.entry.pose;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return { ...displayedFrame(context), joints, limbs: {} };
}
