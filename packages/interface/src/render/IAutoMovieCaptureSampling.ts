/**
 * The seconds a capture draws besides its event windows.
 *
 * `even` samples `[from, to)` every `1 / rate` seconds, each sample moved to
 * the nearest frame of the subject's grid so it is a frame the subject encodes;
 * `to` null runs to the subject's end. `at` draws the given seconds exactly as
 * written.
 *
 * The parser admits nonnegative seconds, a positive rate and a nonempty
 * explicit list; frame planning checks the subject's duration and grid. The
 * list is caller-owned and borrowed by planning.
 */
export type IAutoMovieCaptureSampling =
  | IAutoMovieCaptureSampling.IEven
  | IAutoMovieCaptureSampling.IExplicit;

export namespace IAutoMovieCaptureSampling {
  /**
   * Seconds at an even rate over `[from, to)`, each moved to the nearest frame
   * of the subject's grid.
   */
  export interface IEven {
    /** Samples at an even rate. */
    kind: "even";
    /** First second, inclusive, zero or more. */
    from: number;
    /** End second, exclusive, or null for the subject's end. */
    to: number | null;
    /** Stills per second, positive. */
    rate: number;
  }

  /** Seconds drawn exactly as written. */
  export interface IExplicit {
    /** Explicit seconds. */
    kind: "at";
    /** The seconds, in the order written, at least one. */
    seconds: number[];
  }
}
