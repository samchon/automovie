import type { IAutoMovieVector3 } from "@automovie/interface";

import { segmentShare } from "../segment-geometry/segmentShare";
import type { IEdge } from "./IEdge";

/**
 * Prepare the static stability margin of a point over a support polygon: its
 * plan distance to the polygon's boundary, positive inside and negative
 * outside (McGhee and Frank, "On the stability properties of quadruped creeping
 * gaits", Mathematical Biosciences 3, 1968).
 */
export function supportPrepareMargin(
  polygon: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  if (polygon.length === 0) return (): number => -Infinity;
  const origin: IAutoMovieVector3 = polygon[0]!;
  let area: number = 0;
  const edges: IEdge[] = [];
  for (let i: number = 0; i < polygon.length; ++i) {
    const a: IAutoMovieVector3 = polygon[i]!;
    const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
    const ex: number = b.x - a.x;
    const ez: number = b.z - a.z;
    const span: number = ex * ex + ez * ez;
    // Translate the shoelace sum to the first vertex before multiplying.
    area += (a.x - origin.x) * ez - (a.z - origin.z) * ex;
    edges.push({ x: a.x, z: a.z, ex, ez, span, length: Math.sqrt(span) });
  }
  const side: number = Math.sign(area);
  return (point: IAutoMovieVector3): number => {
    if (side !== 0) {
      let nearest: number = Infinity;
      for (const { x, z, ex, ez, length } of edges) {
        if (length === 0) continue;
        const distance: number =
          (side * (ex * (point.z - z) - ez * (point.x - x))) / length;
        if (distance < 0) {
          nearest = distance;
          break;
        }
        nearest = Math.min(nearest, distance);
      }
      if (nearest >= 0) return nearest;
    }
    let outside: number = Infinity;
    for (const { x, z, ex, ez, span } of edges) {
      const px: number = point.x - x;
      const pz: number = point.z - z;
      const u: number = segmentShare(px * ex + pz * ez, span);
      outside = Math.min(outside, Math.hypot(px - u * ex, pz - u * ez));
    }
    return 0 - outside;
  };
}
