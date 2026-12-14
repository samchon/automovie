import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { pushViolation } from "../validation-shared/pushViolation";

/**
 * Check a scalar against independently open or closed bounds.
 *
 * Either endpoint defaults to included. Use -Infinity for an unbounded lower
 * end and Infinity for an unbounded upper end. Rejection appends one range
 * finding to the supplied collector with the original path and value.
 */
export function validateRange(
  value: number,
  path: string,
  min: number,
  max: number,
  label: string,
  violations: IAutoMovieConstraintViolation[],
  inclusiveMin: boolean = true,
  inclusiveMax: boolean = true,
): void {
  const aboveMin: boolean = inclusiveMin ? value >= min : value > min;
  const belowMax: boolean =
    max === Infinity ? true : inclusiveMax ? value <= max : value < max;
  if (!aboveMin || !belowMax)
    pushViolation(
      violations,
      "range",
      path,
      max === Infinity
        ? `${label} must be ${inclusiveMin ? ">=" : ">"} ${min}, but was ${value}`
        : `${label} must be within ${inclusiveMin ? "[" : "("}${min}, ${max}${inclusiveMax ? "]" : ")"}, but was ${value}`,
      value,
    );
}
