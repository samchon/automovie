/**
 * A connector stop that lies on no walkable surface of its space.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteLandingOffFloor {
  /** Selects an off-floor stop. */
  type: "landing-off-floor";

  /** The connector. */
  connector: string;

  /** The space the stop serves. */
  space: string;
}
