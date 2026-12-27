import type { IAutoMovieCompilerUndecided } from "../../errors/IAutoMovieCompilerUndecided";

/** Tested without a proof and without a witness. */
export interface IAutoMovieStagingOutcomeUndecided extends Omit<
  IAutoMovieCompilerUndecided,
  "representation"
> {
  /** Local evidence when the motion clock cannot distinguish a crossing or an extremum. */
  readonly local?: IAutoMovieStagingOutcomeUndecided.ILocal;
}

export namespace IAutoMovieStagingOutcomeUndecided {
  /** Times in seconds from the absolute start of the examined piece. */
  export interface ILocal {
    /** Absolute motion second of the first local reading. */
    readonly start: number;
    /** Length of the examined piece in local seconds. */
    readonly duration: number;
    /** The bound being compared to the measure in the witness unit. */
    readonly side: "least" | "most";
    /** Signs of measure minus tolerated bound at the start, just after it and at the end. */
    readonly signs: readonly [atStart: number, afterStart: number, atEnd: number];
    /** Distinct threshold roots in each enclosed local time interval, in order. */
    readonly crossings: readonly ICrossing[];
    /** Offset in seconds, measure minus bound and measure in the witness unit. Absent without a local reading. */
    readonly extreme?: readonly [offset: number, difference: number, value: number];
  }

  /** One point or the gap between adjacent local seconds. */
  export interface ICrossing {
    readonly start: number;
    readonly end: number;
    readonly count: number;
    /** Sign of measure minus tolerated bound just after the enclosed roots. */
    readonly after: number;
  }
}
