import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanGraspFrame } from "../grasp/IHumanGraspFrame";
import { prepareHumanHandAlignment } from "../hand-kinematics/prepareHumanHandAlignment";

/** Align the grip axes independently of where the palm touches the solid. */
export function prepareHumanGraspRotation(
  grip: IAutoMovieMotionHumanHand.IFrame,
) {
  const align = prepareHumanHandAlignment(grip);
  return (target: IHumanGraspFrame, tilt: number = 0): IAutoMovieQuaternion =>
    AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.prepareAxisAngle(target.approach)(tilt),
        align({ normal: target.approach, forward: target.axis }),
      ),
    );
}
