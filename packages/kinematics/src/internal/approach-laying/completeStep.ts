import type { IUnitStep } from "./IUnitStep";
import { LEAST_DONE } from "./LEAST_DONE";
import { shareOfDone } from "./shareOfDone";

/**
 * Add to the three cubics of a step the least share at which a target is met with speed.
 *
 * @param times 0, both bends and 1.
 */
export function completeStep(
  peak: number,
  times: Float64Array,
  coefficients: Float64Array,
): IUnitStep {
  const low: number = shareOfDone({ peak, times, coefficients, low: 0 }, LEAST_DONE);
  return { peak, times, coefficients, low };
}
