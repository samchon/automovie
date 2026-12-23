/** A statement with an interval is in force. */
export interface IAutoMovieStagingPredicateActive {
  /** The variant. */
  readonly type: "active";

  /**
   * Id of the statement. A condition may be named too: it is in force in its
   * interval, whatever its answer is.
   */
  readonly statement: string;
}
