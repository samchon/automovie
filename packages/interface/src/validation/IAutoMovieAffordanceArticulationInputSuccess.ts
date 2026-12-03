/** The `success: true` variant of `Input`. */
export interface IAutoMovieAffordanceArticulationInputSuccess {
  /**
   * This input reached an independent articulation through valid ranges and
   * permitted inverses.
   */
  success: true;

  /**
   * Stable affordance id of the terminal independent articulation, not
   * necessarily the originally authored id.
   */
  id: string;

  /**
   * Resolved independent travel: degrees for hinge/knob/crank/wheel, metres
   * for slider/button/pedal/trigger.
   */
  travel: number;
}
