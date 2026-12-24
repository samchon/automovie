
import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/**
 * Borrow the meeting data already evaluated until a terminal guard detaches it.
 */
export function holdSolidTraceMeeting(
  state: AutoMovieGeometrySolidTraceSolve.IObservation | undefined,
  gap: number,
  residual: readonly number[],
  part: IAutoMovieSolidSurface.IJet,
  host: IAutoMovieSolidSurface.IJet,
  budget: number,
): void {
  if (state !== undefined)
    state.meeting = { gap, residual, jacobian: null, part, host, budget };
}
