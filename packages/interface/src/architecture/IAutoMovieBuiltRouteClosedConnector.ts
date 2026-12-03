/** A connector that does not open until after the planned time. */
export interface IAutoMovieBuiltRouteClosedConnector {
  /** Selects a closed connector. */
  type: "closed-connector";

  /** The connector. */
  connector: string;

  /** The shot-local second it opens. */
  availableFrom: number;
}
