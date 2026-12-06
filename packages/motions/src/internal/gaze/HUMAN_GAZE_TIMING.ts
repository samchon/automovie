import type { IHumanGazeTiming } from "./IHumanGazeTiming";

/**
 * The timing of the main sequence and the provisional turn law, for readers
 * that do not read the defaults table.
 */
export const HUMAN_GAZE_TIMING: Readonly<IHumanGazeTiming> = {
  saccadeBase: 0.021,
  saccadeRate: 0.0022,
  turnBase: 0.15,
  turnRate: 0.004,
};
