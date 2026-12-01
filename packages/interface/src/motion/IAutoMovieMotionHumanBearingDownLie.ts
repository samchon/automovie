/**
 * A borne body laid down on the floor
 * (`IAutoMovieMotionHumanBearing.ICouple.down`); the borne part then ends the
 * act on a lying base (`IAutoMovieMotionHumanAuthoring.IPart.ends`), so the
 * next action enters from the floor.
 */
export interface IAutoMovieMotionHumanBearingDownLie {
  /** The variant's tag. */
  type: "lie";

  /** The side the body lies on; on its back (`supine`) when absent. */
  side?: "supine" | "prone" | "left" | "right";
}
