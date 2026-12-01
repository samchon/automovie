import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMoviePoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The posture moves.
 */
export interface IHumanTouchStanceMoves {
  /*
   * A posture with the working girdle lifted and the heels raised.
   * Parameter posture: The posture.
   * Parameter girdle: The girdle's lift, degrees.
   * Parameter degrees: The heels' rise, degrees.
   * Parameter ankles: The feet the heels rise on; the stance's when absent.
   * Parameter share: The share of the reach made, 1 when absent.
   * Returns: The moved posture.
   */
  moved: (
    posture: IAutoMovieMotionHumanPosture,
    girdle: number,
    degrees: number,
    ankles?: IAutoMovieMotionHumanRise.Stance,
    share?: number,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * The trunk turned about its long axis.
   * Parameter posture: The posture.
   * Parameter degrees: The turn, degrees, positive toward the left.
   * Returns: The turned posture.
   */
  twisted: (
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * The turn toward a wrist off to the side.
   * Parameter posture: The posture.
   * Returns: The turn, degrees.
   */
  toward: (posture: IAutoMovieMotionHumanPosture) => number;

  /*
   * The heading's angle to the line from a point to another across the floor,
   * within the turned bones' whole range.
   * Parameter posture: The posture.
   * Parameter from: The line's start, world metres.
   * Parameter point: The line's end, world metres.
   * Returns: The angle, degrees.
   */
  angleTo: (
    posture: IAutoMovieMotionHumanPosture,
    from: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ) => number;

  /*
   * The middle of the shoulder joints on a posture.
   * Parameter posture: The posture.
   * Returns: The middle, world metres.
   */
  shoulders: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3;

  /*
   * The same raised feet fitted for the planned key and for display.
   * Parameter posture: The posture.
   * Parameter ankles: The feet.
   * Parameter degrees: The heels' rise, degrees.
   * Parameter resolution: The borrowed forward-kinematics reader, if any.
   * Returns: The posture on the raised feet.
   */
  planted: (
    posture: IAutoMovieMotionHumanPosture,
    ankles: IAutoMovieMotionHumanRise.Stance,
    degrees: number,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => IAutoMovieMotionHumanPosture;
}
