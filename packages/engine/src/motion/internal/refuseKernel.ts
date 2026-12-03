import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { IAutoMovieEngineRefusal } from "../IAutoMovieEngineRefusal";

/*
 * A kernel's typed refusal: the failed condition, the input at fault, the
 * value measured there and the fix. `feasible` states the admitted range in
 * the value's unit; an absent bound is open.
 */
export function refuseKernel<Kind extends string>(
  type: Kind,
  axis: string,
  value: number,
  fix: string,
  feasible: refuseKernel.IFeasible | null = null,
): IAutoMovieEngineRefusal<Kind> {
  return {
    success: false,
    type,
    axis,
    value,
    feasible:
      feasible === null
        ? null
        : ({
            type: "range",
            minimum: feasible.minimum ?? null,
            maximum: feasible.maximum ?? null,
            unit: feasible.unit,
          } satisfies IAutoMovieMotionTrajectory.IRange),
    fix,
  };
}

export namespace refuseKernel {
  /*
   * The admitted range of a refused value.
   */
  export interface IFeasible {
    minimum?: number;
    maximum?: number;
    unit: string;
  }
}
