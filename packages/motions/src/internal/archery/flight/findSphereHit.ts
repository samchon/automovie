import {
  AutoMovieCorePhysicalProjectile,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieHit, IAutoMovieVector3 } from "@automovie/interface";

import type { IArcheryFlightImpactCandidate } from "./IArcheryFlightImpactCandidate";
import type { IArcheryFlightSphereTarget } from "./IArcheryFlightSphereTarget";

/**
 * Find the earliest entry of the tip parabola into a fixed sphere over
 * `[0, duration]` by delegating to `AutoMovieCorePhysicalProjectile.sphereHit`.
 */
export function findSphereHit(
  tip0: IAutoMovieVector3,
  v0: IAutoMovieVector3,
  gravity: IAutoMovieVector3,
  duration: number,
  target: IArcheryFlightSphereTarget,
): IArcheryFlightImpactCandidate | null {
  const hit: IAutoMovieHit | null = AutoMovieCorePhysicalProjectile.sphereHit(
    { origin: tip0, velocity: v0, gravity },
    { center: target.center, radius: target.radius },
    duration,
  );
  if (hit === null || hit.time <= 0) return null;
  const outward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    hit.point,
    target.center,
  );
  const normal: IAutoMovieVector3 =
    AutoMovieCoreVector3.length(outward) > 1e-12
      ? AutoMovieCoreVector3.normalize(outward)
      : AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.scale(v0, -1));
  return {
    id: target.id,
    elapsed: hit.time,
    point: hit.point,
    normal,
  };
}
