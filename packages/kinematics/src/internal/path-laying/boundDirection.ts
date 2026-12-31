import type { Bounds } from "../path-playing/Bounds";
import { boundPolynomial } from "./boundPolynomial";
import { boundUnit } from "./boundUnit";
import { boundVector } from "./boundVector";
import { scaleBounds } from "./scaleBounds";

/** Share of the greatest squared length of a vector on an interval below which it may vanish there. */
const VANISHING = 1e-12;

/**
 * Greatest sizes of the direction of a vector and of its derivatives over the share of an interval.
 *
 * The squared length is a polynomial of its own, so a vector that only turns gets a length that
 * hardly changes.
 *
 * @param components Coefficients of each component from the lowest order up.
 * @returns `null` when the vector may vanish on the interval, so that its direction has no bound.
 */
export function boundDirection(
  components: readonly (readonly number[])[],
  from: number,
  to: number,
): Bounds | null {
  const vector: Bounds = boundVector(components, from, to);
  const longest: number = vector[0];
  if (longest === 0) return null;
  const square: number[] = [];
  for (const terms of components)
    terms.forEach((one, i) =>
      terms.forEach((other, j) => {
        square[i + j] = (square[i + j] ?? 0) + (one / longest) * (other / longest);
      }),
    );
  const { sizes, least } = boundPolynomial(square, from, to);
  return least <= VANISHING
    ? null
    : boundUnit(scaleBounds(vector, 1 / longest), sizes, least);
}
