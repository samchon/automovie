import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSegment,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/**
 * Immutable solved arm joint angles for a chest-carried hold whose anchor
 * poses are constant across the segment.
 */
export interface IBakedCarryArm {
  readonly carry: IAutoMovieMotionHumanSegment.ICarry;
  readonly shoulderBone: AutoMovieHumanoidBone;
  readonly shoulder: readonly [number, number, number];
  readonly upperBone: AutoMovieHumanoidBone;
  readonly upper: readonly [number, number, number];
  readonly lowerBone: AutoMovieHumanoidBone;
  readonly lower: readonly [number, number, number];
  readonly effectorBone: AutoMovieHumanoidBone;
  readonly effector: readonly [number, number, number];
  readonly seed: IAutoMovieSwivelSeed | null;
}
