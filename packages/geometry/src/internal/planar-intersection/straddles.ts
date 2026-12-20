import { AutoMovieGeometryPlanarEpsilon } from "../../geometry/primitive/AutoMovieGeometryPlanarEpsilon";

/*
 * Are two orientation values strictly on opposite sides of zero?
 */
export function straddles(left: number, right: number): boolean {
  return (
    Math.abs(left) > AutoMovieGeometryPlanarEpsilon &&
    Math.abs(right) > AutoMovieGeometryPlanarEpsilon &&
    left * right < 0
  );
}
