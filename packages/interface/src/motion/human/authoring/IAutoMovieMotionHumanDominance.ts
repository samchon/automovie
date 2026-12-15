import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";

/**
 * A performer's dominant hand and foot: the limbs an action performs with when
 * its author names no side, hand, lead or stance.
 *
 * Dominance only mirrors which limb performs. It never changes an outcome, a
 * target or a contact the action declares, and a side named on the action
 * keeps precedence.
 */
export interface IAutoMovieMotionHumanDominance {
  /**
   * The dominant hand: the one-handed act's hand (a wave, a pick-up, a throw,
   * a handshake's offer) and the rear hand of a guard (`orthodox` for right,
   * `southpaw` for left).
   */
  hand: AutoMovieHumanSide;

  /**
   * The dominant foot: the kicking and leading foot, such as a ball kick's or
   * a step-over's.
   */
  foot: AutoMovieHumanSide;
}
