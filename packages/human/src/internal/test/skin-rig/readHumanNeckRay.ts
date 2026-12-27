import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";

/**
 * Outermost chord across a horizontal ray from the neck axis.
 *
 * @param middle Forward coordinate of the axis at this level, in millimetres.
 * @param turn Degrees from left towards the front.
 * @returns Millimetres along the ray and the original triangle of the chord,
 *   or null where the ray misses this part.
 */
export function readHumanNeckRay(
  contours: readonly IHumanSkinContour[], middle: number, turn: number,
): { radius: number; face: number } | null {
  const cos = AutoMovieGeometryMath.cos(turn * Math.PI / 180);
  const sin = AutoMovieGeometryMath.sin(turn * Math.PI / 180);
  let best: { radius: number; face: number } | null = null;
  for (const { points, chords, faces } of contours)
    for (const [index, [i, k]] of chords.entries()) {
      const a = points[i]!;
      const b = points[k]!;
      const p = (a.z - middle) * cos - a.x * sin;
      const q = (b.z - middle) * cos - b.x * sin;
      if (p * q > 0 || p === q) continue;
      const t = p / (p - q);
      const radius = (a.x + (b.x - a.x) * t) * cos + (a.z + (b.z - a.z) * t - middle) * sin;
      if (radius >= 0 && (!best || radius > best.radius)) best = { radius, face: faces[index]! };
    }
  return best;
}
