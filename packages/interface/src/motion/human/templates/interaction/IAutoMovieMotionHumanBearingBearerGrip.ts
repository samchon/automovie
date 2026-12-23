import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";

/**
 * A bearer's hand on a region of the other bearer: its wrist or forearm,
 * clasped for as long as the coupling holds.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBearingBearerGrip {
  /** The variant's tag. */
  type: "bearer";

  /** The other bearer's role; never the hand's own. */
  role: "bearer" | "second";

  /** The other bearer's region the hand holds. */
  region: AutoMovieHumanoidRegion;

  /**
   * The borne region the clasp closes under: the hand and the clasped wrist
   * both go to that region's place on the key, palm up beneath it, so the two
   * bearers' hands meet there. Absent, the hand goes to the other bearer's
   * region where it lies with that bearer standing.
   */
  at?: AutoMovieHumanoidRegion;
}
