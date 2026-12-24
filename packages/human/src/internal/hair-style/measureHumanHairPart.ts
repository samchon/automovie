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
  const ends: number = Math.min(apart(at, from), apart(at, to));
  const axis: AutoMovieVector3Tuple = cross(from, to);
  const size: number = Math.hypot(...axis);
  if (size < 1e-9) return ends;
  // The nearest place of the whole circle counts when it lies between the ends.
  const off: number = dot(at, axis) / size;
  const [x, y, z]: number[] = at.map(
    (value: number, i: number): number => value - off * axis[i]! / size,
  );
  const flat: AutoMovieVector3Tuple = [x!, y!, z!];
  if (dot(cross(from, flat), axis) < 0 || dot(cross(flat, to), axis) < 0)
    return ends;
  return Math.hypot(off, 1 - Math.hypot(...flat));
}

function apart(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
