import { MOST_COPIES } from "./MOST_COPIES";

/**
 * How many things a declaration builds of an authored count: that many, or none where the
 * count is no whole number from the least to the most.
 *
 * It reports nothing. The declaration hands the authored count itself to the compiler, by
 * `statedCounts` or as a size of its draw, which then has the one finding.
 *
 * @param count The authored count.
 * @param least The fewest the object can have.
 * @param most The most it can have.
 */
export function builtCount(
  count: number,
  least: number,
  most: number = MOST_COPIES,
): number {
  return Number.isSafeInteger(count) && count >= least && count <= most ? count : 0;
}
