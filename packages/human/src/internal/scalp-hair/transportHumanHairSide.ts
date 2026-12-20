import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Carry a side of the hair through the smallest turn between two directions.
 *
 * Ported from `transport_section` in any-hair's
 * native/src/geodesic_and_clumps.cpp at 9279ff132f (Apache-2.0, Copyright 2026
 * DSH Studio).
 *
 * @param side Unit side normal to `from`.
 * @param from Unit direction the side was read at.
 * @param to Unit direction to carry it to.
 * @returns The unit side, or null when a reversal leaves it no direction.
 */
export function transportHumanHairSide(
  side: AutoMovieVector3Tuple,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple | null {
  const cosine: number = Vector.dot(from, to);
  if (cosine < -0.999)
    return Vector.unit(
      Vector.combine([
        [1, side],
        [-Vector.dot(side, to), to],
      ]),
    );
  const axis: AutoMovieVector3Tuple = Vector.cross(from, to);
  const turn: AutoMovieVector3Tuple = Vector.cross(axis, side);
  return Vector.unit(
    Vector.combine([
      [1, side],
      [1, turn],
      [1 / (1 + cosine), Vector.cross(axis, turn)],
    ]),
  );
}
