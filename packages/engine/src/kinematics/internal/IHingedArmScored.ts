import type { IAutoMovieHingedArticulation } from "@automovie/interface";

/*
 * One scored candidate: its rotations, its ROM overshoot and its effort
 * tie-break.
 */
export interface IHingedArmScored extends IAutoMovieHingedArticulation {
  /*
   * A certified lower bound of `overshoot`, known without reading it; with
   * it, `overshoot` is read only where a comparison or a legality test needs
   * it (`hingedSwivelAhead`).
   */
  floor?: number;

  /*
   * Whether `overshoot` is above 0, agreeing with it, where that is cheaper
   * to learn than the overshoot (`hingedSwivelAhead.legal`).
   */
  positive?: () => boolean;

  /*
   * The effort tie-break, compared after the overshoot; a lower bound of it
   * when `exact` is given.
   */
  deviation: number;

  /*
   * The exact tie-break, when `deviation` is only its lower bound; its value
   * is kept in `known` once read.
   */
  exact?: () => number;

  /*
   * The exact tie-break once read.
   */
  known?: number;

  /*
   * The second key, compared between deviations within the sweep's `tie` of
   * each other.
   */
  tiebreak?: () => number;

  /*
   * The second key once read.
   */
  second?: number;
}
