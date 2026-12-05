import { LOG_REMAINDER_COEFFICIENTS } from "./LOG_REMAINDER_COEFFICIENTS";

/**
 * `g(u) = (u - log(1 + u)) / u^2` for `u > -1`: by its Maclaurin series
 * `Σ (-1)^n u^(n-2) / n` from `n = 2` when `|u| < 1/64`, where twelve terms
 * leave a remainder below `64^-12`, and directly otherwise, where the
 * subtraction loses under two decimal digits.
 */
export function logRemainder(u: number): number {
  if (Math.abs(u) >= 1 / 64) return (u - Math.log1p(u)) / (u * u);
  let sum: number = 0;
  for (const coefficient of LOG_REMAINDER_COEFFICIENTS)
    sum = sum * u + coefficient;
  return sum;
}
