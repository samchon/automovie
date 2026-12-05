import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * One subject at one second, evaluated once and read by every consumer.
 */
export interface IHumanFrame {
  /** Film seconds. */
  time: number;

  /** The evaluated posture, every joint written. */
  posture: IAutoMovieMotionHumanPosture;

  /** The same posture as a pose. */
  pose: IAutoMoviePose;

  /** The fits it shows; none before the first action. */
  fits: IAutoMovieMotionHumanComposed.IFits | undefined;
}
