import type { IAutoMovieSolidSurface } from "@automovie/interface";

import type { AutoMovieEngineSolidTraceSolve } from "../../geometry/AutoMovieEngineSolidTraceSolve";

/**
 * Detach the current failure into the observation and return the guard's null.
 *
 * Every vector is copied, so a later reverse continuation cannot change the
 * record.
 */
export function recordSolidTraceFailure(
  state: AutoMovieEngineSolidTraceSolve.IObservation | undefined,
  reason: AutoMovieEngineSolidTraceSolve.Reason,
  chart: readonly number[],
  face: number,
  data: Partial<AutoMovieEngineSolidTraceSolve.IData> = {},
): null {
  if (state !== undefined) {
    const info: Partial<AutoMovieEngineSolidTraceSolve.IData> = {
      ...state.meeting,
      ...data,
    };
    state.failure = {
      reason,
      chart: [...chart],
      face,
      gap: info.gap ?? null,
      residual:
        info.residual === undefined || info.residual === null
          ? null
          : [...info.residual],
      jacobian:
        info.jacobian === undefined || info.jacobian === null
          ? null
          : info.jacobian.map((row: readonly number[]): number[] => [...row]),
      part: jet(info.part ?? null),
      host: jet(info.host ?? null),
      budget: info.budget ?? null,
      lastRejectedTrial:
        state.trial === null
          ? null
          : { ...state.trial, chart: [...state.trial.chart] },
    };
  }
  return null;
}

/** Copy a surface jet's vectors. */
function jet(
  value: IAutoMovieSolidSurface.IJet | null,
): IAutoMovieSolidSurface.IJet | null {
  return value === null
    ? null
    : {
        p: [...value.p],
        u: [...value.u],
        v: [...value.v],
        uu: [...value.uu],
        uv: [...value.uv],
        vv: [...value.vv],
      };
}
