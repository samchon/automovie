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
}
