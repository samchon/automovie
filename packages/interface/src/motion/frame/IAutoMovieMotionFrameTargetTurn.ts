import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * Another target's frame turned about a line through two targets, all three
 * read at the same second: the clasped forearms of an arm-wrestle swaying
 * about the line through the two planted elbows. Its origin and axes are
 * `of`'s, rotated right-handed by `degrees` about the axis through `from`'s
 * origin toward `to`'s. `from` and `to` at one point leave no axis and are
 * refused.
 */
export interface IAutoMovieMotionFrameTargetTurn<
  Of = IAutoMovieMotionFrameTarget,
> {
  /** The variant. */
  type: "turn";

  /** The target whose frame is turned. */
  of: Of;

  /** The target whose origin the axis starts at. */
  from: Of;

  /** The target whose origin the axis points toward. */
  to: Of;

  /** The turn, degrees, right-handed about the axis. */
  degrees: number;
}
