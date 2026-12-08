import type { IAutoMovieSolidSurface } from "@automovie/interface";

import type { AutoMovieEngineSolidTraceSolve } from "../../geometry/AutoMovieEngineSolidTraceSolve";

/**
 * Borrow the meeting data already evaluated until a terminal guard detaches it.
 */
export function holdSolidTraceMeeting(
  state: AutoMovieEngineSolidTraceSolve.IObservation | undefined,
  gap: number,
  residual: readonly number[],
  part: IAutoMovieSolidSurface.IJet,
  host: IAutoMovieSolidSurface.IJet,
  budget: number,
): void {
  if (state !== undefined)
    state.meeting = { gap, residual, jacobian: null, part, host, budget };
}
