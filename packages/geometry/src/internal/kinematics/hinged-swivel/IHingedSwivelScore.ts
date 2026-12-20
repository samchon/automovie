/**
 * A candidate's comparator keys.
 */
export interface IHingedSwivelScore {
  /**
   * ROM overshoot plus obstruction, degrees; zero is legal.
   */
  overshoot: number;

  /**
   * A certified lower bound of the overshoot, known without reading it.
   */
  floor?: number;

  /**
   * Whether the overshoot is above 0, agreeing with it, where that is
   * cheaper to learn than the overshoot (`isHingedSwivelLegal`).
   */
  positive?: () => boolean;

  /**
   * The deviation, or its lower bound when `exact` is given.
   */
  deviation: number;

  /**
   * The exact deviation.
   */
  exact?: () => number;

  /**
   * A second key, unused by this search's policy.
   */
  tiebreak?: () => number;
}
