/**
 * A borne body laid down on the floor
 * (`IAutoMovieMotionHumanBearing.ICouple.down`). The borne part records a
 * lying base in `IAutoMovieMotionHumanPreparedPart.ends` so the next action
 * enters from the floor.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBearingDownLie {
  /** The variant's tag. */
  type: "lie";

  /** The side the body lies on; on its back (`supine`) when absent. */
  side?: "supine" | "prone" | "left" | "right";
}
