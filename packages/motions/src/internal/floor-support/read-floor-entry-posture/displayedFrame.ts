import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import {
  humanPostureHeadingAngles,
} from "../../body-kinematics/humanPostureHeadingAngles";

/**
 * Read the original displayed root/heading without copying unrelated joints
 * for a reference-only observation.
 */
export function displayedFrame(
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
