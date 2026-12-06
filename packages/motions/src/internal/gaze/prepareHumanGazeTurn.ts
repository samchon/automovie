import { HUMAN_GAZE_TIMING } from "./HUMAN_GAZE_TIMING";
import type { IHumanGazeTiming } from "./IHumanGazeTiming";

/**
 * Seconds of a head or trunk turn of an amplitude (provisional).
 * Parameter timing: The turn law; `TIMING` when absent.
 * Returns: The reader of the seconds of an amplitude, degrees.
 */
export function prepareHumanGazeTurn(
  timing: IHumanGazeTiming = HUMAN_GAZE_TIMING,
): (amplitude: number) => number {
  const { turnBase, turnRate }: IHumanGazeTiming = timing;
  return (amplitude: number): number =>
    turnBase + turnRate * Math.abs(amplitude);
}
