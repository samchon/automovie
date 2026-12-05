import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanLimbFitFrame,
  IAutoMoviePose,
} from "@automovie/interface";

import { frameHumanLimbPoint } from "./frameHumanLimbPoint";

/**
 * A pose in the frame: its root moved and turned; its joints as they are.
 * Parameter frame: The frame.
 * Parameter pose: The pose, with a root.
 * Returns: The pose in the frame.
 */
export function frameHumanLimbPose(
  frame: IAutoMovieMotionHumanLimbFitFrame.IFrame,
  pose: IAutoMoviePose,
): IAutoMoviePose {
  if (pose.root === null) return pose;
  return {
    ...pose,
    root: {
      ...pose.root,
      translation: frameHumanLimbPoint(frame, pose.root.translation),
      rotation: AutoMovieEngineQuaternion.multiply(
        frame.into,
        pose.root.rotation,
      ),
    },
  };
}
