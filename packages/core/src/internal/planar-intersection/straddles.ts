import { AutoMovieCorePlanarEpsilon } from "../../geometry/primitive/AutoMovieCorePlanarEpsilon";

/*
 * Are two orientation values strictly on opposite sides of zero?
 */
export function straddles(left: number, right: number): boolean {
  return (
    Math.abs(left) > AutoMovieCorePlanarEpsilon &&
    Math.abs(right) > AutoMovieCorePlanarEpsilon &&
    left * right < 0
  );
}
