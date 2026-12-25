import type { ICurveTerm } from "./ICurveTerm";
import type { IUnitStep } from "./IUnitStep";
import { readTerm } from "./readTerm";

/**
 * Lay a step in time so that it is 1 at its target.
 *
 * @param begin The second at which it begins.
 * @param seconds Seconds from there to the target.
 * @param share Share of the whole step at which the target is met. It runs on behind it.
 */
export function placeStep(
  step: IUnitStep,
  begin: number,
  seconds: number,
  share: number,
  sizes: Float64Array,
): ICurveTerm {
  const whole: number = seconds / share;
  const [done] = readTerm(step, share, "left");
  const coefficients: Float64Array = step.coefficients.map((value, index) => {
    const order: number = index % 4;
    return value / done / (order === 0 ? 1 : order === 1 ? whole : order === 2 ? whole * whole : whole * whole * whole);
  });
  return {
    times: step.times.map((at) => begin + at * whole),
    coefficients,
    sizes,
  };
}
