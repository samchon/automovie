import { HUMAN_GAZE_TIMING } from "./HUMAN_GAZE_TIMING";
import type { IHumanGazeTiming } from "./IHumanGazeTiming";

/**
 * Seconds of a saccade of an amplitude (the main sequence, Bahill et al.
 * 1975).
 * Parameter timing: The main sequence; `TIMING` when absent.
 * Returns: The reader of the seconds of an amplitude, degrees.
 */
export function prepareHumanGazeSaccade(
  timing: IHumanGazeTiming = HUMAN_GAZE_TIMING,
): (amplitude: number) => number {
  const { saccadeBase, saccadeRate }: IHumanGazeTiming = timing;
  return (amplitude: number): number =>
    saccadeBase + saccadeRate * Math.abs(amplitude);
}
