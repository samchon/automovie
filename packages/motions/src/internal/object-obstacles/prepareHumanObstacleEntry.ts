import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanObstacleEdge } from "./IHumanObstacleEdge";
import type { IHumanObstacleSolid } from "./IHumanObstacleSolid";

/**
 * The share of a path at which it enters a convex footprint, or null when it
 * misses it.
 */
export function prepareHumanObstacleEntry(
  footprint: readonly IAutoMovieVector3[],
): IHumanObstacleSolid["enters"] {
  // The polygon's turning sense, so the inward side of an edge is known
  // whichever way its corners are listed.
  let area: number = 0;
  for (let i: number = 0; i < footprint.length; i++) {
    const p: IAutoMovieVector3 = footprint[i]!;
    const q: IAutoMovieVector3 = footprint[(i + 1) % footprint.length]!;
    area += p.x * q.z - q.x * p.z;
  }
  const sense: number = area >= 0 ? 1 : -1;
  const edges: readonly IHumanObstacleEdge[] = footprint.map(
    (p: IAutoMovieVector3, i: number): IHumanObstacleEdge => {
      const q: IAutoMovieVector3 = footprint[(i + 1) % footprint.length]!;
      return { p, ex: q.x - p.x, ez: q.z - p.z };
    },
  );
  return (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ): number | null => {
    let enter: number = 0;
    let leave: number = 1;
    for (const { p, ex, ez } of edges) {
      // Inside is where this reads positive.
      const start: number =
        sense * (ex * (from.z - p.z) - ez * (from.x - p.x));
      const rate: number = sense * (ex * dz - ez * dx);
      if (Math.abs(rate) < 1e-12) {
        if (start < 0) return null;
        continue;
      }
      const ratio: number = -start / rate;
      if (rate > 0) enter = Math.max(enter, ratio);
      else leave = Math.min(leave, ratio);
      if (enter > leave) return null;
    }
    return enter;
  };
}
