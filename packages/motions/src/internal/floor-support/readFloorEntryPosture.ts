import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  humanPostureHeadingAngles,
} from "../../posture/internal/humanPostureHeadingAngles";

/*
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

/*
 * Read the original displayed root/heading without copying unrelated joints
 * for a reference-only observation.
 */
function displayedFrame(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
): Pick<IAutoMovieMotionHumanPosture, "root" | "yaw" | "pitch" | "roll"> {
  const pose: IAutoMoviePose = context.entry.pose;
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  return pose.root === undefined || pose.root === null
    ? {
        root: posture.root,
        yaw: posture.yaw,
        pitch: posture.pitch,
        roll: posture.roll,
      }
    : {
        root: pose.root.translation,
        ...humanPostureHeadingAngles(pose.root.rotation),
      };
}
