import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { readHumanBeneath } from "../../authoring/internal/readHumanBeneath";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";

/*
 * The body beneath placed at a key's second.
 */
export function placeHumanBeneath(
  context: IAutoMovieMotionHumanActionContext,
  seconds: number,
): IAutoMovieSkeletonPoseResolution.IReading {
  return context.body.poseResolution.read(
    assembleHumanPosture(context.body, readHumanBeneath(context, seconds)).pose,
  );
}
