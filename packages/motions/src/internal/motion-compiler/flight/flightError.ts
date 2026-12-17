import type { IAutoMovieCoreKernelError } from "@automovie/core";

/** Address an unsupported contact or response at the failing operand. */
export function flightError<Cause extends string>(
  cause: Cause,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieCoreKernelError<Cause> {
  return {
    domain: "constraint",
    kind: "physics",
    severity: "error",
    cause,
    axis,
    path: `$input.${axis}`,
    value,
    feasible: null,
    expected: fix,
    reason: `${axis} violates the flight's ${cause} constraint.`,
    fix,
  };
}
