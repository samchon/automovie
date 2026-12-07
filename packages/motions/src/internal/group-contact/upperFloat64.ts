import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * Widen a computed bound to the next binary64 above it, so a bound rounded
 * to nearest still holds; zero stays zero, as an exact bound.
 *
 * @param value The bound as computed.
 * @returns The adjacent larger double, or 0 for 0.
 */
export function upperFloat64(value: number): number {
  return value === 0 ? 0 : AutoMovieEngineMath.adjacentFloat64(value, true);
}
