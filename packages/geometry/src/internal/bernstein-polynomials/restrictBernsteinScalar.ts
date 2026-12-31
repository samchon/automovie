import { mixCoordinate } from "../curve/engineCurveMath64/mixCoordinate";
import { splitBernsteinScalar } from "./splitBernsteinScalar";

/**
 * Restrict scalar coefficients while preserving their original chart
 * authority.
 */
export function restrictBernsteinScalar(
  c: readonly number[],
  a: number,
  b: number,
): number[] {
  if (a < 0 || b <= a || b > 1)
    throw new Error("A restriction must lie in its original chart");
  const owned: number[] = b === 1 ? c.slice() : splitBernsteinScalar(c, b)[0];
  // Reducing the owned row leaves its right-hand coefficients in place, so the
  // discarded left part is never stored.
  const start: number = a / b;
  if (start > 0)
    for (let n: number = owned.length; n > 1; --n)
      for (let i: number = 1; i < n; ++i)
        owned[i - 1] = mixCoordinate(owned[i - 1]!, owned[i]!, start);
  return owned;
}
