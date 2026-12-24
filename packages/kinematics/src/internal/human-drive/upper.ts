import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

// Only for nonnegative bounds. An overflow makes the certificate unavailable.
export function upper(value: number): number {
  return value < Number.MAX_VALUE
    ? Math3.adjacentFloat64(value, true)
    : Infinity;
}
