import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Distance of a place of the scalp from a part, as a share of the head's radius.
 *
 * @param line Unit directions of the part.
 * @param at Direction of the place, unit length.
 */
export function measureHumanHairPart(
  line: readonly AutoMovieVector3Tuple[],
  at: AutoMovieVector3Tuple,
): number {
  let least: number = Infinity;
  for (let i: number = 1; i < line.length; ++i)
    least = Math.min(least, reach(at, line[i - 1]!, line[i]!));
  return least;
}

/** Distance of a direction from the shorter arc between two others. */
function reach(
  at: AutoMovieVector3Tuple,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): number {
  const axis: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(from, to);
  const size: number = AutoMovieGeometrySolidVector.norm(axis);
  if (size < 1e-9) return Math.min(AutoMovieGeometrySolidVector.distance(at, from), AutoMovieGeometrySolidVector.distance(at, to));
  // The nearest place of the whole circle counts when it lies between the ends.
  const off: number = AutoMovieGeometrySolidVector.dot(at, axis) / size;
  const [x, y, z]: number[] = at.map(
    (value: number, i: number): number => value - off * axis[i]! / size,
  );
  const flat: AutoMovieVector3Tuple = [x!, y!, z!];
  if (
    AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(from, flat), axis) < 0 ||
    AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(flat, to), axis) < 0
  )
    return Math.min(AutoMovieGeometrySolidVector.distance(at, from), AutoMovieGeometrySolidVector.distance(at, to));
  return AutoMovieGeometryMath.hypot(off, 1 - AutoMovieGeometrySolidVector.norm(flat));
}
