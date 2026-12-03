import type { IAutoMovieSolidSurface } from "@automovie/interface";

import type { AutoMovieEngineSolidTraceSolve } from "../AutoMovieEngineSolidTraceSolve";

/*
 * Bounded observations of already executed trace guards, with no geometry
 * queries.
 */
export namespace AutoMovieSolidTraceObservation {
  /*
   * Retain one actually rejected host trial and return its unchanged null.
   */
  export function reject(
    state: AutoMovieEngineSolidTraceSolve.IObservation | undefined,
    reason: AutoMovieEngineSolidTraceSolve.Reason,
    chart: readonly number[],
    face: number,
  ): null {
    if (state !== undefined) state.trial = { reason, chart: [...chart], face };
    return null;
  }
  /*
   * Borrow current already evaluated meeting data until a terminal guard
   * detaches it.
   */
  export function hold(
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
  /*
   * Detach the actual current failure and return the original null guard
   * result.
   */
  export function fail(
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

  /*
   * Add bounded direction evidence after the original failure text.
   */
  export function format(
    detail: string,
    directions: readonly AutoMovieEngineSolidTraceSolve.IDirection[],
  ): string {
    return (
      detail +
      " | walkFailure=" +
      JSON.stringify(
        { stage: "length-walk", directions },
        (_key: string, value: unknown): unknown => value,
      )
    );
  }
}

/*
 * Copy actual already-read vectors so reverse continuation cannot mutate the
 * failure record.
 */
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
