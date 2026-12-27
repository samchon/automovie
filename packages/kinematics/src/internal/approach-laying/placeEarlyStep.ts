import type { ICurveTerm } from "./ICurveTerm";
import type { IUnitStep } from "./IUnitStep";
import { LEAST_DONE } from "./LEAST_DONE";
import { placeRunOut } from "./placeRunOut";
import { placeStep } from "./placeStep";
import { readTerm } from "./readTerm";

/**
 * Lay a step in time so that it is 1 at its target, and let its speed run out behind it.
 *
 * A step that is met early would still gain speed behind its target and go many times its way. So it
 * is cut there and goes on as far as one that has done `LEAST_DONE` at its target. The acceleration
 * jumps at the target.
 *
 * @param begin The second at which it begins.
 * @param seconds Seconds from there to the target.
 * @param share Share of the whole step at which the target is met.
 */
export function placeEarlyStep(
  step: IUnitStep,
  begin: number,
  seconds: number,
  share: number,
  sizes: Float64Array,
): ICurveTerm {
  const whole: ICurveTerm = placeStep(step, begin, seconds, share, sizes);
  const target: number = begin + seconds;
  const [, rate] = readTerm(whole, target, "left");
  // What runs out goes half as far as its speed alone would in that time.
  const rest: ICurveTerm = placeRunOut(
    target,
    (2 * (1 - LEAST_DONE)) / LEAST_DONE / rate,
    sizes,
  );
  const pieces: number = whole.times.findIndex((second) => second >= target);
  return {
    times: Float64Array.of(...whole.times.subarray(0, pieces), ...rest.times),
    coefficients: Float64Array.of(
      ...whole.coefficients.subarray(0, 4 * pieces),
      ...rest.coefficients.map((value, index) => (index % 4 === 0 ? 1 : 0) + rate * value),
    ),
    sizes,
  };
}
