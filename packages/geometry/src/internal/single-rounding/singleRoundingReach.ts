import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";

/**
 * Measure how far a place with these coordinates may be off after single-precision
 * rounding through a chain of transforms.
 *
 * @reference [Higham, Accuracy and Stability of Numerical Algorithms](https://epubs.siam.org/doi/book/10.1137/1.9780898718027): a chain of n roundings is off by the share n u / (1 - n u)
 * @param coordinates The coordinates of the place, or of both corners of a box, in any unit.
 * @returns The distance in the same unit, 0 at the origin.
 */
export function singleRoundingReach(...coordinates: readonly number[]): number {
  let farthest: number = 0;
  for (const value of coordinates)
    farthest = Math.max(farthest, Math.abs(value));
  // Divide once by the exact reciprocal of gamma, then enclose that rounding.
  return farthest === 0 ? 0 : adjacentFloat64(farthest / DIVISOR, true);
}

/**
 * Roundings that a place goes through at most: four for each coordinate of a transform of
 * four rows, for a chain of sixteen transforms. Chosen, not measured.
 */
const ROUNDINGS: number = 64;

/** Share by which one rounding to the nearest number of single precision may be off. */
const ROUNDING: number = 1 / 16_777_216;

/** Reciprocal of Higham's gamma for the chosen chain of relative roundings. */
const DIVISOR: number = 1 / (ROUNDINGS * ROUNDING) - 1;
