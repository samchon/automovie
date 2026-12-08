/**
 * A gaze shift's timing: the saccade's main sequence and the head and trunk
 * turn time, each an intercept in seconds and a rate in seconds per degree.
 */
export interface IHumanGazeTiming {
  /**
   * The saccade's intercept, seconds (0.021).
   */
  saccadeBase: number;

  /**
   * The saccade's rate, seconds per degree (0.0022).
   */
  saccadeRate: number;

  /**
   * A head or trunk turn's intercept, seconds (0.15).
   */
  turnBase: number;

  /**
   * A head or trunk turn's rate, seconds per degree (0.004).
   */
  turnRate: number;
}
