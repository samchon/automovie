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
  return ways.flatMap((way, i) => {
    const [before, corner, after]: AutoMovieVector3Tuple[] = [
      points[i]!,
      points[i + 1]!,
      points[i + 2]!,
    ];
    const towards = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const far: number = V.norm(V.sub(point, corner!));
      return betweenHumanPoints(
        corner!,
        point,
        far > 0 ? Math.min(MOST, way / far) : 0,
      );
    };
    const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
      towards(before!),
      towards(after!),
    ];
    return SHARES.map((t) =>
      betweenHumanPoints(
        betweenHumanPoints(from, corner!, t),
        betweenHumanPoints(corner!, to, t),
        t,
      ),
    );
  });
}

/** A corner takes at most this share of the way to the next one, so two corners never meet. */
const MOST: number = 0.46;
