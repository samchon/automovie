/** A connector stop that lies on no walkable surface of its space. */
export interface IAutoMovieBuiltRouteLandingOffFloor {
  /** Selects an off-floor stop. */
  type: "landing-off-floor";

  /** The connector. */
  connector: string;

  /** The space the stop serves. */
  space: string;
}
