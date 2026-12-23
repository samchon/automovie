/** A statement with an interval is in force. */
export interface IAutoMovieStagingPredicateActive {
  /** The variant. */
  readonly type: "active";

  /** Id of the statement. */
  readonly statement: string;
}
