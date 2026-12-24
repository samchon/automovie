/**
 * Clear width in metres that a hinged leaf leaves in its opening.
 *
 * The leaf is a box that fills the opening when shut. Its hinge lies on the
 * face it opens toward, at the edge. The result is the width of a straight
 * passage square to the opening, between the leaf and the edge it latches to.
 * It is zero while the leaf still crosses the whole opening.
 */
export interface IAutoMovieModelSwingClearance<
  Dimension extends string = string,
> {
  readonly type: "swing-clearance";

  /** Positive width of the leaf and its opening in metres. */
  readonly width: Dimension;

  /** Thickness of the leaf in metres, not negative. */
  readonly thickness: Dimension;

  /** Turn of the leaf from shut in degrees, from 0 to 180. */
  readonly angle: Dimension;
}
