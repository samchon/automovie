import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64, cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { roundSegments } from "../model-form/roundSegments";
import { addScaled, cross, distance, dot, length, normalize, subtract } from "../vectors/vector3";

/**
 * Round the turns of a line of straight lengths by a circle that touches both of them.
 *
 * Two turns share the length between them evenly, and one beside an end has all of it. A
 * turn that needs more takes the largest radius that fits.
 */
export function bentPoints(points: readonly IAutoMovieVector3[], radius: number): IAutoMovieVector3[] {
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
    const sine: number = length(cross(way, next));
    // The tangent of half the turn. One that runs straight on or back on itself has no circle.
    const lean: number = sine / (1 + cosine);
    if (!(lean > 1e-9 && lean < 1e9)) return [point];
    const reach: number = Math.min(room, radius * lean);
    const round: number = reach / lean;
    const degrees: number = (atan2Binary64(sine, cosine) * 180) / Math.PI;
    const start: IAutoMovieVector3 = addScaled(point, way, -reach);
    // Square to the first length, toward the second one.
    const inward: IAutoMovieVector3 = normalize(addScaled(next, way, -cosine));
    const steps: number = roundSegments(2 * round, degrees);
    return Array.from({ length: steps + 1 }, (_, i): IAutoMovieVector3 => {
      const angle: number = ((i / steps) * degrees * Math.PI) / 180;
      return addScaled(addScaled(start, way, round * sinBinary64(angle)), inward, round * (1 - cosBinary64(angle)));
    });
  });
}
