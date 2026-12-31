import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Points on each corner, as shares of its curve: the middles of its quarters. So
 * two corners that take up the whole way between them have no points that meet,
 * and the loft through the courses does not fold back there.
 */
const SHARES: readonly number[] = [0.125, 0.375, 0.625, 0.875];
/**
 * Draw each corner in the plane of its two tangent rays. A rational
 * quadratic with the cosine of half the turn as its middle weight gives
 * a circular fillet for equal tangent lengths. Shortening just one ray
 * gives the corresponding elliptic arc without moving the other contact.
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
  let corner = points[1]!;
  let entry = AutoMovieGeometrySolidVector.sub(points[0]!, corner);
  let incoming = AutoMovieGeometrySolidVector.norm(entry);
  for (let i = 0; i < ways.length; ++i) {
    const after = points[i + 2]!;
    const exit = AutoMovieGeometrySolidVector.sub(after, corner);
    const outgoing = AutoMovieGeometrySolidVector.norm(exit);
    const way = ways[i]!;
    const from: number = incoming > 0 ? Math.min(MOST, way / incoming) : 0;
    const to: number = outgoing > 0 ? Math.min(MOST, way / outgoing) : 0;
    const cosine: number = incoming > 0 && outgoing > 0
      ? -AutoMovieGeometrySolidVector.dot(entry, exit) / (incoming * outgoing) : 1;
    const weight: number = Math.sqrt(Math.max(0, (1 + Math.min(1, cosine)) / 2));
    for (const t of SHARES) {
      const s: number = 1 - t;
      const denominator: number = s * s + 2 * weight * s * t + t * t;
      const profile: AutoMovieVector2Tuple = [from * s * s / denominator, to * t * t / denominator];
      rounded.push(AutoMovieGeometrySolidVector.combine([[1, corner], [profile[0], entry], [profile[1], exit]]));
    }
    // The previous exit is this corner's entry. Its limit depends on
    // the corner, so only the edge length carries across.
    entry = AutoMovieGeometrySolidVector.scale(exit, -1);
    corner = after;
    incoming = outgoing;
  }
  return rounded;
}

/** A corner takes at most this share of the way to the next one, so two corners never meet. */
const MOST: number = 0.46;
