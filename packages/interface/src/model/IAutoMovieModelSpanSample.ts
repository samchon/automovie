import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Resolved line anchors and span in model metres. */
export interface IAutoMovieModelSpanSample {
  readonly type: "span";
  readonly span: IAutoMovieModelSpanSample.ILine;
}

/** What a span gives. */
export namespace IAutoMovieModelSpanSample {
  /** Where a taut line runs. */
  export interface ILine {
    /** Its first end with what it runs on beyond a holding site, metres. */
    from: IAutoMovieVector3;

    /** Its other end, likewise. */
    to: IAutoMovieVector3;

    /** Distance between the two, metres. */
    length: number;

    /**
     * Whether the ends are closer than the line's rest length; false for a line
     * that states none.
     */
    slack: boolean;
  }
}
