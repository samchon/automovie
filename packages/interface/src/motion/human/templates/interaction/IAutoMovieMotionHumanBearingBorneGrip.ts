import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";

/**
 * A bearer's hand on a region of the borne body.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBearingBorneGrip {
  /** The variant's tag. */
  type: "borne";

  /** The borne region the hand holds. */
  region: AutoMovieHumanoidRegion;
}
