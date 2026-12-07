import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/**
 * The body beneath placed at a second.
 */
export function preparePlaceHumanBeneath(
  context: IAutoMovieMotionHumanActionContext,
): (t: number) => IAutoMovieSkeletonPoseResolution.IReading {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  return (t: number): IAutoMovieSkeletonPoseResolution.IReading =>
    body.poseResolution.read(assemble(beneath(t)).pose);
}
