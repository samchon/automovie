import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * A point inside a socket on its axis: a bore's bottom, a scabbard's throat, a
 * keyway's end. Its axes are the socket's, whose +Y points out of the mouth.
 */
export interface IAutoMovieMotionFrameTargetWithin<
  Of = IAutoMovieMotionFrameTarget,
> {
  /** The variant. */
  type: "within";

  /** The socket's mouth. */
  of: Of;

  /**
   * How far inside the mouth, metres; the socket's own declared depth when
   * absent.
   *
   * @exclusiveMinimum 0
   */
  depth?: number;
}
