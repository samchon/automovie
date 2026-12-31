import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/** The begin or the end of a statement that lasts. */
export interface IAutoMovieInstantEdge {
  /** The variant. */
  readonly type: "edge";

  /**
   * Id of a statement with an interval, or of a choice. A choice begins at its
   * moment and ends with the last moment of the group that was taken, so what
   * follows every outcome is stated once. What was called off early has ended at
   * the moment that called it off. A group has no edge of its own, so one of its
   * statements is named. The id is found as `IAutoMovieStagingGroup` tells, and a
   * leading `../` looks for it outside of the nearest scope around the reference.
   */
  readonly statement: string;

  /** Which edge. */
  readonly side: "begin" | "end";

  /** Seconds after it, negative for before. Absent, 0. */
  readonly offset?: IAutoMovieStagingNumber;

  /**
   * Pass of the cycle that owns the statement, as on a named instant.
   *
   * @multipleOf 1
   */
  readonly pass?: number;

  /**
   * Passes by which the edge is later than the pass that names it, negative
   * for earlier. Only inside the cycle that owns it, or in an exclusion that
   * comes `every` pass of it, and never with `pass`. A pass that does not run
   * gives the end of the cycle, or its begin.
   *
   * @multipleOf 1
   */
  readonly later?: number;
}
