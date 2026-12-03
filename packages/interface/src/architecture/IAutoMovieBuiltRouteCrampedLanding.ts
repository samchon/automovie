/** A connector stop with no clear floor point beside it. */
export interface IAutoMovieBuiltRouteCrampedLanding {
  /** Selects a cramped stop. */
  type: "cramped-landing";

  /** The connector. */
  connector: string;

  /** The space the stop serves. */
  space: string;
}
