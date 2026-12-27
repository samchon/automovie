/**
 * The last entry of an outline of which one half is stated. All that stands before it comes
 * back mirrored in the reverse order, so half a violin body gives the whole.
 *
 * A point on the line of the mirror, an arc round it or a bow over it that is its own image
 * stands once.
 */
export interface IAutoMovieModelOutlineMirror {
  /** The axis that crosses the line of the mirror. */
  across: "x" | "y";

  /**
   * Where the line stands on that axis, metres.
   *
   * @default 0
   */
  at?: number;
}
