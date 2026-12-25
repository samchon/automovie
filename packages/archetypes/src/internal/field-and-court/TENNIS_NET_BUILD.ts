import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";

/**
 * A tennis net's own sizes where the author states none, metres.
 *
 * ITF Rule 1 gives the limits the model takes: the cord at most 0.8 cm, the
 * centre strap at most 5 cm wide and the post at most 2.5 cm above the cord.
 * The undrawn panel's thickness is an estimate.
 */
export const TENNIS_NET_BUILD: Readonly<AutoMovieArchetypeTennisNet.IBuild> = {
  cord: 0.008,
  strap: 0.05,
  above: 0.025,
  /**
   * Visible tape width in metres, inside ITF Rule 1's 50 to 63.5 mm band.
   */
  tape: 0.055,
  /** Representative 45 mm mesh pitch in metres (Edwards doubles tennis nets). */
  pitch: 0.045,
  /** Representative 3.5 mm twine in metres (Edwards doubles tennis nets). */
  twine: 0.0035,
  panel: 0.005,
};
