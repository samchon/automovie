/** The begin or the end of a statement that lasts. */
export interface IAutoMovieInstantEdge {
  /** The variant. */
  readonly type: "edge";

  /** Id of a statement with an interval. */
  readonly statement: string;

  /** Which edge. */
  readonly side: "begin" | "end";

  /** Seconds after it, negative for before. Absent, 0. */
  readonly offset?: number;

  /**
   * Pass of the cycle that owns the statement, as on a named instant.
   *
   * @multipleOf 1
   */
  readonly pass?: number;

  /**
   * Passes by which the edge is later than the pass that names it, negative
   * for earlier. Only inside the cycle that owns it and never with `pass`. A
   * pass that does not run gives the end of the cycle, or its begin.
   *
   * @multipleOf 1
   */
  readonly later?: number;
}
