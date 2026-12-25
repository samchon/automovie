import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Resolved line anchors and span in model metres. */
export interface IAutoMovieModelSpanSample {
  readonly type: "span";
  readonly span: IAutoMovieModelSpanSample.ILine;
}

/** What a span gives. */
export namespace IAutoMovieModelSpanSample {
  /** Where a line runs. */
  export interface ILine {
    /** Its first end with what it runs on beyond a holding site, metres. */
    from: IAutoMovieVector3;

    /** Its other end, likewise. */
    to: IAutoMovieVector3;

    /** Length of the tight way between the two over all that the line passes, metres. */
    length: number;

    /**
     * Whether that way is shorter than the line's rest length; false for a line
     * that states none.
     */
    slack: boolean;
  }
}
