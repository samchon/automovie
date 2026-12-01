/** A connector narrower than the mover. */
export interface IAutoMovieBuiltRouteNarrowConnector {
  /** Selects a narrow connector. */
  type: "narrow-connector";

  /** The connector. */
  connector: string;

  /** Its least usable width in metres. */
  width: number;
}
