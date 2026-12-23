import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";


/**
 * Largest step up to one keeping scalar and orthant pairs nonnegative.
 *
 * @param state The current iterate.
 * @param step The step direction.
 * @param equalities The leading zero-cone rows, which have no sign bound.
 * @returns The step length.
 */
export function readQuadraticInteriorStepLength(
  state: IAutoMovieQuadraticState,
  step: IAutoMovieQuadraticState,
  equalities: number,
): number {
  let length: number = 1;
  if (step.tau < 0) length = Math.min(length, -state.tau / step.tau);
  if (step.kappa < 0) length = Math.min(length, -state.kappa / step.kappa);
  for (let row: number = equalities; row < state.z.length; row++) {
    if (step.z[row]! < 0)
      length = Math.min(length, -state.z[row]! / step.z[row]!);
    if (step.s[row]! < 0)
      length = Math.min(length, -state.s[row]! / step.s[row]!);
  }
  return length;
}
