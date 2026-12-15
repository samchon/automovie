import type { AutoMovieCoreSolidTraceSolve } from "../../geometry/solid/AutoMovieCoreSolidTraceSolve";
import { copySolidSurfaceJet } from "./copySolidSurfaceJet";

/**
 * Detach the current failure into the observation and return the guard's null.
 *
 * Every vector is copied, so a later reverse continuation cannot change the
 * record.
 */
export function recordSolidTraceFailure(
  state: AutoMovieCoreSolidTraceSolve.IObservation | undefined,
  reason: AutoMovieCoreSolidTraceSolve.Reason,
  chart: readonly number[],
  face: number,
  data: Partial<AutoMovieCoreSolidTraceSolve.IData>
    & Pick<AutoMovieCoreSolidTraceSolve.IRejected, "errors"> = {},
): null {
  if (state !== undefined) {
    const info: Partial<AutoMovieCoreSolidTraceSolve.IData> = {
      ...state.meeting,
      ...data,
    };
    state.failure = {
      reason,
      chart: [...chart],
      face,
      ...(data.errors === undefined ? {} : { errors: data.errors }),
      gap: info.gap ?? null,
      residual:
        info.residual === undefined || info.residual === null
          ? null
          : [...info.residual],
      jacobian:
        info.jacobian === undefined || info.jacobian === null
          ? null
          : info.jacobian.map((row: readonly number[]): number[] => [...row]),
      part: copySolidSurfaceJet(info.part ?? null),
      host: copySolidSurfaceJet(info.host ?? null),
      budget: info.budget ?? null,
      lastRejectedTrial:
        state.trial === null
          ? null
          : { ...state.trial, chart: [...state.trial.chart] },
    };
  }
  return null;
}
