import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot, subtract } from "../vectors/vector3";
import type { ISweepMeshRing } from "./ISweepMeshRing";

/**
 * Find where a sweep bends more tightly than its section allows.
 *
 * A wall runs on as long as every point of the section advances with the spine. On the
 * inside of a bend of curvature k a point that lies e metres towards the centre
 * advances by 1 - k e, so it stands at the radius of the bend and turns back within
 * it. Between two rings that advance falls evenly with the size of the section, which
 * gives the largest size that still fits.
 *
 * @returns The tightest place, as the ring before it and the share of the section's size
 *   that fits there, or null where nothing folds.
 */
export function findSweepFold(
  rings: readonly ISweepMeshRing[],
): { readonly ring: number; readonly fits: number } | null {
  let worst: { ring: number; fits: number } | null = null;
  for (let ring: number = 0; ring + 1 < rings.length; ++ring) {
    const [near, far]: [ISweepMeshRing, ISweepMeshRing] = [
      rings[ring]!,
      rings[ring + 1]!,
    ];
    const way: IAutoMovieVector3 = subtract(
      far.frame.origin,
      near.frame.origin,
    );
    const advance: number = dot(way, way);
    for (const [j, point] of near.points.entries()) {
      const own: number = dot(subtract(far.points[j]!, point), way);
      // The spine advances by `advance` and the section takes `advance - own` of it.
      if (own <= 0 && advance / (advance - own) < (worst?.fits ?? Infinity))
        worst = { ring, fits: advance / (advance - own) };
    }
  }
  return worst;
}
