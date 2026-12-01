import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import type { IHumanTrunkPoseKneeShares } from "./IHumanTrunkPoseKneeShares";

/*
 * A knee crouch's raw geometry bound for one set of shares, read at the
 * trunk's inclination at the lowest pose (`kneeLegs`).
 */
export type HumanTrunkPoseKneeAtShare = (
  posture: IAutoMovieMotionHumanPosture,
  shares: IHumanTrunkPoseKneeShares,
) => (
  inclination: number,
  resolution?: IAutoMoviePoseResolution.ISource,
) => IAutoMovieMotionHumanPosture;
