import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * What `lieDown.plan` prepared for its `release`.
 */
export interface ILieDownReleasePrepared {
  /**
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The posture placed at the first phase's end.
   */
  from: IAutoMovieMotionHumanPosture;

  /**
   * The posture placed at the second's.
   */
  to: IAutoMovieMotionHumanPosture;

  /** The supported seat hands off to legs extended over the floor. */
  unloadFeet: boolean;
}
