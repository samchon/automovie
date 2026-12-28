import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { betweenHumanPoints } from "./betweenHumanPoints";

/**
 * Points on each corner, as shares of its curve: the middles of its quarters. So
 * two corners that take up the whole way between them have no points that meet,
 * and the loft through the courses does not fold back there.
 */
const SHARES: readonly number[] = [0.125, 0.375, 0.625, 0.875];
/**
 * Round the corners of a course. Each turns along a quadratic Bezier curve
 * which begins and ends at a given way from the corner.
 *
 * @param points The course with both its ends, which are not returned.
 * @param ways Way of each corner between the ends, in millimetres.
 */
export function roundHumanCourse(
  points: readonly AutoMovieVector3Tuple[],
  ways: readonly number[],
): AutoMovieVector3Tuple[] {
  if (!ways.length) return [];
  const rounded: AutoMovieVector3Tuple[] = [];
  let before = points[0]!;
  let corner = points[1]!;
  let incoming = V.norm(V.sub(before, corner));
  for (let i = 0; i < ways.length; ++i) {
    const after = points[i + 2]!;
    const outgoing = V.norm(V.sub(after, corner));
    const way = ways[i]!;
    const from = betweenHumanPoints(
      corner,
      before,
      incoming > 0 ? Math.min(MOST, way / incoming) : 0,
    );
    const to = betweenHumanPoints(
      corner,
      after,
      outgoing > 0 ? Math.min(MOST, way / outgoing) : 0,
    );
    for (const t of SHARES)
      rounded.push(betweenHumanPoints(
        betweenHumanPoints(from, corner, t),
        betweenHumanPoints(corner, to, t),
        t,
      ));
    // The previous exit is this corner's entry. Its limit depends on
    // the corner, so only the edge length carries across.
    before = corner;
    corner = after;
    incoming = outgoing;
  }
  return rounded;
}

/** A corner takes at most this share of the way to the next one, so two corners never meet. */
const MOST: number = 0.46;
