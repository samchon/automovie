/**
 * A connector stop whose clear floor point lies where its space's stated
 * volume does not reach the mover's height.
 */
export interface IAutoMovieBuiltRouteLowLanding {
  /** Selects a low stop. */
  type: "low-landing";

  /** The connector. */
  connector: string;

  /** The space the stop serves. */
  space: string;
}
