import type {
  IAutoMovieErrorRange,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCoreKernelError } from "../../motion/evaluation/IAutoMovieCoreKernelError";

/** Report the specific clock input that stopped preparation. */
export function refuseCycle<Cause extends string>(
  cause: Cause,
  axis: string,
  value: number,
  reason: string,
  fix: string,
  feasible: IAutoMovieErrorRange | null,
): IAutoMovieResult.IFailure<null, IAutoMovieCoreKernelError<Cause>> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind: "range",
        severity: "error",
        cause,
        axis,
        path: `$input.${axis}`,
        value,
        reason,
        expected: fix,
        fix,
        feasible,
      },
    ],
  };
}
