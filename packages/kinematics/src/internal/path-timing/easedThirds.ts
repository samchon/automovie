import type { IEasedStep } from "./IEasedStep";

/**
 * The step that belongs to a peak and a first bend.
 *
 * Speed and acceleration are 0 at both ends, the acceleration is 0 at the peak,
 * and the step ends at 1. These four conditions leave the first bend free.
 *
 * @param peak Share at which the step is fastest.
 * @param first The first bend, above 0 and below the peak.
 */
export function easedThirds(peak: number, first: number): IEasedStep {
  const second: number = (peak * (1 - first)) / (1 - peak);
  const rise: number = (1 - first) / first;
  const turn: number = -(1 - first + second) / (second - first);
  const fall: number = second / (1 - second);
  const late: number = 1 - first;
  const last: number = 1 - second;
  // Three times integrated, a unit of the third derivative that begins at a bend
  // adds a sixth of the cubed rest of the time.
  const scale: number = 6 /
    (rise +
    (turn -
    rise) * late * late * late +
    (fall -
    turn) * last * last * last);
  return {
    bends: [first, second],
    thirds: [scale * rise, scale * turn, scale * fall],
  };
}
