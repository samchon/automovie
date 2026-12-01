/**
 * The records of `AutoMovieMotionHumanTangle` in `@automovie/motions`, which
 * measures how close a body's parts come to passing through each other.
 */
export namespace IAutoMovieMotionHumanTangle {
  /** A pair's excess and the travel that keeps it. */
  export interface IMargin {
    /** How deep beyond the reference the pair lies, metres; zero or more. */
    excess: number;

    /** The travel margin, metres (`AutoMovieMotionHumanTangle.margin`). */
    base: number;
  }
}
