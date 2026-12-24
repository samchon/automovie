import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ISightCone } from "./ISightCone";
import { SIGHT_SLACK } from "./SIGHT_SLACK";

/**
 * The directions common to two cones, where null is every direction.
 *
 * The edges of the first are cut by each plane of the second in turn
 * (Sutherland and Hodgman, "Reentrant Polygon Clipping", 1974).
 */
export function narrowSightCone(
  sight: ISightCone | null,
  opening: ISightCone | null,
): ISightCone | null {
  if (sight === null) return opening;
  if (opening === null) return sight;
  let rays: IAutoMovieVector3[] = sight.rays;
  for (const plane of opening.planes)
    rays = rays.flatMap((ray, index) => {
      const next: IAutoMovieVector3 = rays[(index + 1) % rays.length]!;
      const here: number = V.dot(ray, plane);
      const there: number = V.dot(next, plane);
      const kept: IAutoMovieVector3[] = here >= -SIGHT_SLACK ? [ray] : [];
      if (here >= -SIGHT_SLACK !== there >= -SIGHT_SLACK) {
        const at: number = Math.min(1, Math.max(0, here / (here - there)));
        kept.push(V.normalize(V.addScaled(V.scale(ray, 1 - at), next, at)));
      }
      return kept;
    });
  return { rays, planes: [...sight.planes, ...opening.planes] };
}
