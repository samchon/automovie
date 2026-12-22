import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A hand ready to play: its fingers bent, and where their ends are on it. */
export interface IScoreHand {
  readonly joints: readonly IAutoMovieJointPose[];
  /** The ends that play, in the hand bone. */
  readonly tips: ReadonlyMap<IAutoMovieMotionHumanHand.DigitSurface, IAutoMovieVector3>;
  /** The turn in the hand bone whose +Y points out of the surface that the fingers press. */
  readonly out: IAutoMovieQuaternion;
}
