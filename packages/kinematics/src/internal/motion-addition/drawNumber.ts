import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Draw a normal number of deviation 1 that lies within two deviations of 0.
 *
 * An even number in the range is taken with a chance of `e^(-x²/2)`, else the next pair is drawn.
 * So the numbers that are taken have that density, which is the normal one with its tails cut
 * off. Its area is 0.6 of that of the range, so six of ten pairs are taken, and its deviation is
 * 0.88. It needs only the exponential, so it has equal bits on every machine.
 *
 * @param keys What tells this draw from others: the seed, then what is drawn for.
 */
export function drawNumber(...keys: readonly number[]): number {
  for (let count: number = 0;; ++count) {
    const value: number = MOST *
      (2 * AutoMovieGeometryMath.seededValue(SPREAD, ...keys, count, 0) -
      1);
    if (
      AutoMovieGeometryMath.seededValue(SPREAD, ...keys, count, 1) <
      AutoMovieGeometryMath.exp((-value * value) / 2)
    )
      return value;
  }
}

/** Tells these draws from others of the same seed. */
const SPREAD: number = 0x73707264;

/** Standard deviations beyond which no number lies. */
const MOST: number = 2;
