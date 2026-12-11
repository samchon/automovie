import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import type { IAutoMovieEngineKernelError } from "../../motion/IAutoMovieEngineKernelError";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

/** Carry a numerical kernel's finding through the public result boundary. */
export function admitKernelResult<T, Cause extends string>(
  result: IAutoMovieMotionPreparationSuccess<T> | IAutoMovieEngineRefusal<Cause>,
): IAutoMovieEngineKernelError.IResult<T, Cause> {
  if (result.success) return result;
  const { type: cause, axis, value, feasible, fix }: IAutoMovieEngineRefusal<Cause> = result;
  return {
    success: false,
    value: null,
    errors: [{
      domain: "constraint",
      kind: feasible === null ? "physics" : "range",
      severity: "error",
      cause,
      axis,
      path: axis.startsWith("$") ? axis : `$input.${axis}`,
      value,
      feasible: feasible === null
        ? null
        : {
            kind: "range",
            minimum: feasible.minimum,
            maximum: feasible.maximum,
            unit: feasible.unit,
          },
      expected: fix,
      reason: `${axis} violates the kernel's ${cause} constraint.`,
      fix,
    }],
  };
}
