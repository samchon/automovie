import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { SupportOffset as HumanPhysicsSupportOffset } from "./SupportOffset";

/**
 * Project the centre onto the closest part of its support hull reachable
 * along a horizontal unit direction. A point already inside moves zero.
 */
export function prepareSupportOffset(): (
  support: IAutoMovieMotionHumanBalance.ISupport,
  direction: IAutoMovieVector3,
) => HumanPhysicsSupportOffset {
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return (
    support: IAutoMovieMotionHumanBalance.ISupport,
    direction: IAutoMovieVector3,
  ): HumanPhysicsSupportOffset => {
    const hull: IAutoMovieVector3[] = hullOf(support.points);
    if (hull.length < 3) return null;
    let from: number = -Infinity;
    let to: number = Infinity;
    for (let i: number = 0; i < hull.length; ++i) {
      const a: IAutoMovieVector3 = hull[i]!;
      const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      const dx: number = b.x - a.x;
      const dz: number = b.z - a.z;
      const offset: number =
        dx * (support.centre.z - a.z) - dz * (support.centre.x - a.x);
      const slope: number = dx * direction.z - dz * direction.x;
      if (slope > 0) from = Math.max(from, -offset / slope);
      else if (slope < 0) to = Math.min(to, -offset / slope);
      else if (offset < 0) return null;
    }
    return from <= to ? Math.max(from, Math.min(0, to)) : null;
  };
}
