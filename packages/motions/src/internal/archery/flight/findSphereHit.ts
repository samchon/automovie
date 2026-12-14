import {
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieHit, IAutoMovieVector3 } from "@automovie/interface";

import type { IArcheryFlightImpactCandidate } from "./IArcheryFlightImpactCandidate";
import type { IArcheryFlightSphereTarget } from "./IArcheryFlightSphereTarget";

/**
 * Find the earliest entry of the tip parabola into a fixed sphere over
 * `[0, duration]` by delegating to `AutoMovieEnginePhysicalProjectile.sphereHit`.
 */
export function findSphereHit(
  tip0: IAutoMovieVector3,
  v0: IAutoMovieVector3,
  gravity: IAutoMovieVector3,
  duration: number,
  target: IArcheryFlightSphereTarget,
): IArcheryFlightImpactCandidate | null {
  const hit: IAutoMovieHit | null = AutoMovieEnginePhysicalProjectile.sphereHit(
    { origin: tip0, velocity: v0, gravity },
    { center: target.center, radius: target.radius },
    duration,
  );
  if (hit === null || hit.time <= 0) return null;
  const outward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    hit.point,
    target.center,
  );
  const normal: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(outward) > 1e-12
      ? AutoMovieEngineVector3.normalize(outward)
      : AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.scale(v0, -1));
  return {
    id: target.id,
    elapsed: hit.time,
    point: hit.point,
    normal,
  };
}
