import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";

/**
 * Retain one rejected host trial and return the guard's unchanged null.
 */
export function rejectSolidTraceTrial(
  state: AutoMovieGeometrySolidTraceSolve.IObservation | undefined,
  reason: AutoMovieGeometrySolidTraceSolve.Reason,
  chart: readonly number[],
  face: number,
  errors?: readonly IAutoMovieGeometryError[],
): null {
  if (state !== undefined)
    state.trial =
      { reason, chart: [...chart], face, ...(errors === undefined ? {} : { errors }) };
  return null;
}
