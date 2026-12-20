import { AutoMovieGeometryPeriodicCubic } from "@automovie/geometry";
/**
 * Conservative complete range of the existing periodic cubic, in its control units.
 */
export function humanPeriodicRailRangeOf(
  values: readonly number[],
): readonly [number, number] {
  if (values.length < 3)
    throw new Error("periodic rail needs at least three controls");
  return AutoMovieGeometryPeriodicCubic.create(values).range();
}
