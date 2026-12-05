/**
 * An arm blend's arcs.
 */
export interface IHumanArmObservationArcsRate {
  /**
   * The elbow's arc, metres.
   */
  elbow: number;

  /**
   * The wrist's arc, metres.
   */
  wrist: number;

  /**
   * The middle fingertip's arc, metres.
   */
  tip: number;

  /**
   * The elbow's and the wrist's fastest travel a unit of a timed blend, metres;
   * zero when the blend is not timed.
   */
  peak: number;
}
