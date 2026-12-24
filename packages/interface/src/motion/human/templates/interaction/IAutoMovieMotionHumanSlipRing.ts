import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * Slip a ring onto a partner's finger: the partner presents a hand, the
 * dresser's other hand holds it from below, and the hand that holds the ring
 * brings its hole onto the fingertip and slides it along the finger to its
 * base, where it is worn on the finger's proximal bone from then on and the
 * dresser lets go.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSlipRing {
  /**
   * The ring's scene subject, held at entry in the dresser's ring hand, with a
   * `wear` socket whose `+Y` is its hole's axis.
   */
  prop: string;

  /** The performer the ring is put on, who presents the hand first. */
  partner: string;

  /**
   * The partner's hand the ring goes on; the one that is not the partner's
   * dominant hand when absent.
   */
  hand?: AutoMovieHumanSide;

  /** The finger; the ring finger when absent. */
  finger?: IAutoMovieMotionHumanSlipRing.Finger;

  /**
   * The dresser's hand that holds the ring; the one holding it as the act
   * starts when absent. The other
   * hand holds the partner's hand.
   */
  side?: AutoMovieHumanSide;
}

/** Companion types of {@link IAutoMovieMotionHumanSlipRing}. */
export namespace IAutoMovieMotionHumanSlipRing {
  /** The fingers a ring is worn on. */
  export type Finger = "index" | "middle" | "ring" | "little";
}
