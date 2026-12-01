import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";

/*
 * The body beneath placed at a key's second.
 */
export function placeHumanBeneath(
  context: IAutoMovieMotionHumanActionContext,
  seconds: number,
): IAutoMovieSkeletonPoseResolution.IReading {
  return context.body.poseResolution.read(
    assembleHumanPosture(context.body, prepareHumanBeneath(context)(seconds))
      .pose,
  );
}
