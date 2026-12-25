import { spacingOf } from "../internal/comparison/spacingOf.ts";

/**
 * The tolerance of a result that differs from the exact one by rounding alone:
 * some units in the last place of the largest value that took part.
 *
 * An exact result, such as a copied value, takes 0 instead, and a solved one the
 * tolerance that its solver declares.
 *
 * @param value The expected value, or the largest term of the sum behind it.
 * @param count How many roundings the arithmetic may add up.
 * @param format The format in which the result was stored.
 */
export function ulps(
  value: number,
  count: number,
  format: "double" | "single" = "double",
): number {
  return count * spacingOf(value, format);
}
