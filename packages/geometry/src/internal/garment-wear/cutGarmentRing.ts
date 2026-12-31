import type { IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import { outlineCentroid } from "../planar-outline/outlineCentroid";
import * as V from "../vectors/vector3";
import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentRing } from "./IGarmentRing";
import type { IGarmentSection } from "./IGarmentSection";
import { prepareGarmentCrossings } from "./prepareGarmentCrossings";

const hull2D = prepareConvexHull2D();

/**
 * Cut a part of a wearer into sections square to its line.
 *
 * A level at which the part has no surface takes the section of the nearest that has one. Where no
 * level has any, the stated curve is the section.
 *
 * @param surfaces What lies there, each with its faces that belong to the part.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): a limb as convex sections along its axis
 */
export function cutGarmentRing(
  ring: IGarmentRing,
  surfaces: readonly { places: readonly IAutoMovieVector3[]; faces: readonly number[] }[],
  levels: readonly number[],
): IGarmentSection[] {
  const prepared = surfaces
    .filter(({ faces }) => faces.length > 0)
    .map(({ places, faces }) => ({
      places,
      faces,
      visit: prepareGarmentCrossings(places, faces),
    }));
  const found: (IGarmentSection | null)[] = levels.map((level) => {
    const frame: IGarmentRing.IFrame = ring.frame(level);
    const { origin, along, side, front } = frame;
    const points: { x: number; y: number; z: number }[] = [];
    for (const { places, faces, visit } of prepared)
      visit(frame, (first) => {
        const corners: IAutoMovieVector3[] = [0, 1, 2].map((k) => places[faces[first + k]!]!);
        const heights: number[] = corners.map((corner) => V.dot(V.subtract(corner, origin), along));
        for (let k: number = 0; k < 3; ++k) {
          const next: number = (k + 1) % 3;
          const [a, b] = [corners[k]!, corners[next]!];
          const [low, high] = [heights[k]!, heights[next]!];
          if (low >= 0 === high >= 0) continue;
          const hit: IAutoMovieVector3 = V.addScaled(a, V.subtract(b, a), low / (low - high));
          // A folded part may enter this plane elsewhere. Test the intersection,
          // since neither end of a long edge need be close to this section.
          if (Math.abs(ring.nearest(hit, true).level - level) > ring.radius)
            continue;
          const at: IAutoMovieVector3 = V.subtract(hit, origin);
          points.push({ x: V.dot(at, side), y: 0, z: V.dot(at, front) });
        }
      });
    // The outline goes round these points in whatever order they come.
    return outline(points);
  });
  if (found.every((section) => !section)) {
    const { origin, side, front } = ring.frame(0);
    const stated: IGarmentSection = outline(ring.points.map((point) => {
      const at: IAutoMovieVector3 = V.subtract(point, origin);
      return { x: V.dot(at, side), y: 0, z: V.dot(at, front) };
    })) ?? { centre: [0, 0], radii: new Float64Array(GARMENT_LANES).fill(ring.radius) };
    return levels.map(() => stated);
  }
  const first: number = found.findIndex((section) => !!section);
  let last: number = found.length - 1;
  while (!found[last]) --last;
  return found.map((section, i) => {
    for (let k: number = 1; !section; ++k)
      section = found[i + k] ?? found[i - k] ?? null;
    return i < first || i > last ? { ...section, extended: true } : section;
  });
}

function outline(
  points: readonly { x: number; y: number; z: number }[],
): IGarmentSection | null {
  const hull = hull2D(points);
  if (hull.length < 3) return null;
  // A diagonal can add a collinear point to the section without changing its centre.
  const { x: u, y: v } = outlineCentroid(
    hull.map(({ x, z }) => ({ x, y: z })),
  );
  return {
    centre: [u, v],
    radii: Float64Array.from({ length: GARMENT_LANES }, (_, lane) => {
      const angle: number = 2 * Math.PI * lane / GARMENT_LANES;
      const [x, z] = [cosBinary64(angle), sinBinary64(angle)];
      let radius: number = 0;
      for (const [i, a] of hull.entries()) {
        const b = hull[(i + 1) % hull.length]!;
        // The outline crosses the ray where it changes sides of it.
        const p: number = x * (a.z - v) - z * (a.x - u);
        const q: number = x * (b.z - v) - z * (b.x - u);
        if (p >= 0 === q >= 0) continue;
        const t: number = p / (p - q);
        radius = Math.max(radius, x * (a.x - u + t * (b.x - a.x)) + z * (a.z - v + t * (b.z - a.z)));
      }
      return radius;
    }),
  };
}
