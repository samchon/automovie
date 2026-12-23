/**
 * Release both hands while the engaged sites stay closed.
 *
 * @todo Waits for the engine to draw an opening's rim along a chain of any rig,
 *   and to attach cloth points at declared times. Then those goals and
 *   attachments replace this type.
 */
export interface IAutoMovieMotionMovementClothClosureRelease {
  readonly type: "release";

  /** The film second the hands let go. */
  readonly start: number;

  /** The film second the pause ends, after `start`. */
  readonly end: number;
}
