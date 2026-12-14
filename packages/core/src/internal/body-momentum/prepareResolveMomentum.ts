import type {
  IAutoMovieBodyMomentum,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IMomentumMeasure } from "./IMomentumMeasure";
import type { IPosedBody } from "./IPosedBody";
import { prepareResolveMomentumBetween } from "./prepareResolveMomentumBetween";
import { prepareResolveMomentumPose } from "./prepareResolveMomentumPose";

export function prepareResolveMomentum(
  model: IAutoMovieResolveCenterOfMass.IModel,
): (
  before: IAutoMovieResolvedBones,
  after: IAutoMovieResolvedBones,
  duration: number,
) => IAutoMovieBodyMomentum {
  const pose: (
    bones: IAutoMovieResolvedBones,
  ) => IPosedBody =
    prepareResolveMomentumPose(model);
  const between: (
    before: IPosedBody,
    after: IPosedBody,
    duration: number,
  ) => IMomentumMeasure =
    prepareResolveMomentumBetween(model);
  return (
    before: IAutoMovieResolvedBones,
    after: IAutoMovieResolvedBones,
    duration: number,
  ): IAutoMovieBodyMomentum => {
    if (duration <= 0)
      throw new Error(
        `The momentum needs a positive interval, got ${duration}`,
      );
    return between(pose(before), pose(after), duration);
  };
}
