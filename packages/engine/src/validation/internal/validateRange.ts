import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { pushViolation } from "./pushViolation";

/*
 * Require a value between independently configured open/closed endpoints.
 *
 * Both endpoints default to inclusive. An infinite bound is an unbounded end,
 * and an infinite value is compared by IEEE order like any other. Refusals
 * retain the authored value.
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
