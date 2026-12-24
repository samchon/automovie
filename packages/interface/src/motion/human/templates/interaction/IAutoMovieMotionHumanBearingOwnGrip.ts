import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";

/**
 * A bearer's hand on its own other wrist or forearm, as each bearer of a
 * four-hand seat holds one of its own wrists; never the hand's own wrist.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBearingOwnGrip {
  /** The variant's tag. */
  type: "own";

  /** The bearer's own region the hand holds, on the other arm. */
  region: AutoMovieHumanoidRegion;

  /**
   * The borne region the grip closes under, palm up beneath it, as for a
   * clasp; absent, the region where it lies with the bearer standing.
   */
  at?: AutoMovieHumanoidRegion;
}
