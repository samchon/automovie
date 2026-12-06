import { AutoMovieEnginePlanarEpsilon } from "../../geometry/AutoMovieEnginePlanarEpsilon";

/*
 * Are two orientation values strictly on opposite sides of zero?
 */
export function straddles(left: number, right: number): boolean {
  return (
    Math.abs(left) > AutoMovieEnginePlanarEpsilon &&
    Math.abs(right) > AutoMovieEnginePlanarEpsilon &&
    left * right < 0
  );
}
