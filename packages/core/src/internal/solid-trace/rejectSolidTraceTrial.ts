import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { AutoMovieCoreSolidTraceSolve } from "../../geometry/solid/AutoMovieCoreSolidTraceSolve";

/**
 * Retain one rejected host trial and return the guard's unchanged null.
 */
export function rejectSolidTraceTrial(
  state: AutoMovieCoreSolidTraceSolve.IObservation | undefined,
  reason: AutoMovieCoreSolidTraceSolve.Reason,
  chart: readonly number[],
  face: number,
  errors?: readonly IAutoMovieGeometryError[],
): null {
  if (state !== undefined)
    state.trial =
      { reason, chart: [...chart], face, ...(errors === undefined ? {} : { errors }) };
  return null;
}
