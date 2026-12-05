import { prepareHumanProjectileWindow } from "../../prop-flight/prepareHumanProjectileWindow";

/**
 * The span of one sweep.
 */
export interface ISpan {
  /**
   * The film second of the flight's zero.
   */
  zero: number;

  /**
   * Seconds after its zero the film still runs.
   */
  horizon: number;

  /** Whether the whole flight clears the existing root rejection sphere. */
  clear: ReturnType<typeof prepareHumanProjectileWindow>;
}
