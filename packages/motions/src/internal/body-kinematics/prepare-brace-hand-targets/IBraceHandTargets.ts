import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The fixed geometry of the palms' set goals. */
export interface IBraceHandTargets {
  body: IAutoMovieMotionHumanBody;

  /**
   * The body's measure.
   */
  m: IAutoMovieMotionHumanBody["measure"];

  /**
   * The kind of brace, which sets the orientation and height of the palms.
   */
  kind: IAutoMovieMotionHumanBase.IBrace["kind"];

  /**
   * The force's line toward its source, on the floor.
   */
  toward: IAutoMovieVector3;

  /**
   * The body's left, on the floor.
   */
  left: IAutoMovieVector3;

  /**
   * How far ahead of the sternum the palms come (`brace.AHEAD`).
   */
  AHEAD: number;

  /**
   * How far out from the sternum each palm stands (`brace.SPREAD`).
   */
  SPREAD: number;

  /**
   * How far below the sternum the palms receive a body (`brace.RECEIVE`).
   */
  RECEIVE: number;

  /**
   * The elbows' outward hint (`brace.ELBOW_OUT`).
   */
  ELBOW_OUT: number;
}
