import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { roundSegments } from "../model-form/roundSegments";
import {
  addScaled,
  cross,
  distance,
  dot,
  length,
  normalize,
  subtract,
} from "../vectors/vector3";

/**
 * Round the turns of a line of straight lengths by a circle that touches both of them.
 *
 * Two turns share the length between them evenly, and one beside an end has all of it. A
 * turn that needs more takes the largest radius that fits. A corner stays where it lies on its
 * circle, as on a straight way, and where the circle is a point, as where the line runs back on
 * itself.
 */
export function bentPoints(
  points: readonly IAutoMovieVector3[],
  radius: number,
): IAutoMovieVector3[] {
  return points.flatMap((point, k): IAutoMovieVector3[] => {
    const [before, after] = [points[k - 1], points[k + 1]];
    if (!before || !after) return [point];
    const room: number = Math.min(
      distance(before, point) / (k === 1 ? 1 : 2),
      distance(point, after) / (k === points.length - 2 ? 1 : 2),
    );
    if (room <= 0) return [point];
    const [way, next] = [normalize(subtract(point, before)), normalize(subtract(after, point))];
    const cosine: number = dot(way, next);
    const turn: number = atan2Binary64(length(cross(way, next)), cosine);
    const [halfSine, halfCosine] = [sinBinary64(turn / 2), cosBinary64(turn / 2)];
    // The circle leaves both lengths at its radius times the tangent of half the turn, and passes
    // the corner at that times the tangent of a quarter of it.
    const lean: number = halfSine / halfCosine;
    const reach: number = Math.min(room, radius * lean);
    // Binary64 places the corner no finer than this, so within it both are one point.
    const grain: number = Number.EPSILON * Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z), room);
    if (reach * halfSine <= grain * (1 + halfCosine)) return [point];
    const round: number = reach / lean;
    if (round <= grain) return [point];
    const start: IAutoMovieVector3 = addScaled(point, way, -reach);
    // Square to the first length, toward the second one.
    const inward: IAutoMovieVector3 = normalize(addScaled(next, way, -cosine));
    const steps: number = roundSegments(2 * round, (turn * 180) / Math.PI);
    return Array.from({ length: steps + 1 }, (_, i): IAutoMovieVector3 => {
      const angle: number = (i / steps) * turn;
      return addScaled(addScaled(start, way, round * sinBinary64(angle)), inward, round * (1 - cosBinary64(angle)));
    });
  });
}
