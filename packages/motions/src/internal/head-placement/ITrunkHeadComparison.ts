import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ITrunkHeadComparison {
  gap(posture: IAutoMovieMotionHumanPosture): number;
  fit(
    posture: IAutoMovieMotionHumanPosture,
    joints: readonly AutoMovieHumanoidBone[],
    target: IAutoMovieVector3,
    separation: number,
    tolerance: number,
  ): IAutoMovieMotionHumanPosture;
}
