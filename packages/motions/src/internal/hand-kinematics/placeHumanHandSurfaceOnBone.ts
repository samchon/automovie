import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Keep the original final subtraction and ownership in one numerical owner.
 */
function placed(
  at: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
  shift: IAutoMovieVector3,
): IAutoMovieMotionHumanHand.IWrist {
  return { point: AutoMovieCoreVector3.subtract(at, shift), rotation: turn };
}

export { placed as placeHumanHandSurfaceOnBone };
