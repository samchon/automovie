import { HUMAN_GAZE_TIMING } from "./HUMAN_GAZE_TIMING";
import type { IHumanGazeTiming } from "./IHumanGazeTiming";

/*
 * Seconds of a saccade of an amplitude (the main sequence, Bahill et al.
 * 1975).
 * Parameter amplitude: Degrees.
 * Parameter timing: The main sequence; `TIMING` when absent.
 * Returns: Seconds.
 */
export function humanGazeSaccade(
  amplitude: number,
  timing: IHumanGazeTiming = HUMAN_GAZE_TIMING,
): number {
  return timing.saccadeBase + timing.saccadeRate * Math.abs(amplitude);
}
