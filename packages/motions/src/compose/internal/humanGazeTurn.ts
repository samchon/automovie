import { HUMAN_GAZE_TIMING } from "./HUMAN_GAZE_TIMING";
import type { IHumanGazeTiming } from "./IHumanGazeTiming";

/*
 * Seconds of a head or trunk turn of an amplitude (provisional).
 * Parameter amplitude: Degrees.
 * Parameter timing: The turn law; `TIMING` when absent.
 * Returns: Seconds.
 */
export function humanGazeTurn(amplitude: number, timing: IHumanGazeTiming = HUMAN_GAZE_TIMING): number {
  return timing.turnBase + timing.turnRate * Math.abs(amplitude);
}
