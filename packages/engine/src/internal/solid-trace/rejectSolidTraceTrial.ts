import type { AutoMovieEngineSolidTraceSolve } from "../../geometry/AutoMovieEngineSolidTraceSolve";

/**
 * Retain one rejected host trial and return the guard's unchanged null.
 */
export function rejectSolidTraceTrial(
  state: AutoMovieEngineSolidTraceSolve.IObservation | undefined,
  reason: AutoMovieEngineSolidTraceSolve.Reason,
  chart: readonly number[],
  face: number,
): null {
  if (state !== undefined) state.trial = { reason, chart: [...chart], face };
  return null;
}
