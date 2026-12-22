import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";

/**
 * Drop the points of a guide that lie on a chord of their neighbours.
 *
 * Each kept chord starts at the last kept point and runs as far as every point
 * between stays within the tolerance, the chord stays outside the skin and its
 * length stays within an eighth of the guide, which the width profile of a card
 * needs. Both ends stay.
 *
 * @param cranium Head the guide stays outside.
 * @param points Root to tip, three numbers each, metres.
 * @param tolerance Largest distance of a dropped point from its chord, metres.
 */
export function thinHumanHair(
  cranium: Pick<IHumanHairCranium, "obstruct">,
  points: readonly number[],
  tolerance: number,
): number[] {
  const count: number = points.length / 3;
  function at(index: number): AutoMovieVector3Tuple {
    return [points[3 * index]!, points[3 * index + 1]!, points[3 * index + 2]!];
  }
  let extent: number = 0;
  for (let k: number = 1; k < count; ++k) extent += distance(at(k - 1), at(k));
  function clear(from: number, to: number): boolean {
    const [a, b]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [at(from), at(to)];
    if (distance(a, b) > extent / 8) return false;
    for (let k: number = from + 1; k < to; ++k)
      if (stray(at(k), a, b) > tolerance) return false;
    return cranium.obstruct(a, b) === null;
  }
  const kept: number[] = points.slice(0, 3);
  let from: number = 0;
  while (from + 1 < count) {
    let to: number = from + 1;
    while (to + 1 < count && clear(from, to + 1)) ++to;
    kept.push(...at(to));
    from = to;
  }
  return kept;
}

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
}

/** Distance of a point from a segment. */
function stray(
  point: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  const dx: number = b[0] - a[0];
  const dy: number = b[1] - a[1];
  const dz: number = b[2] - a[2];
  const square: number = dx * dx + dy * dy + dz * dz;
  const share: number = square === 0
    ? 0
    : Math.min(1, Math.max(0, ((point[0] - a[0]) * dx +
      (point[1] - a[1]) * dy + (point[2] - a[2]) * dz) / square));
  return distance(point, [a[0] + share * dx, a[1] + share * dy, a[2] + share * dz]);
}
