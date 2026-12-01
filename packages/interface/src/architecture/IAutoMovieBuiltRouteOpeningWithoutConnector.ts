/** An opening toward an unreached space that no connector passes through. */
export interface IAutoMovieBuiltRouteOpeningWithoutConnector {
  /** Selects an opening without a connector. */
  type: "opening-without-connector";

  /** The opening. */
  opening: string;

  /** The reached space it opens from. */
  from: string;

  /** The unreached space it opens into. */
  to: string;
}
