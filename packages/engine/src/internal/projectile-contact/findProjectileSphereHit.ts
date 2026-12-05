import type {
  IAutoMovieProjectile,
  IAutoMovieSphere,
  IAutoMovieHit,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineAir } from "../../physics/AutoMovieEngineAir";
import { prepareProjectileSegmentSphere } from "./prepareProjectileSegmentSphere";

/**
 * March a {@link IAutoMovieProjectile} over `[0, tMax]` in `steps` straight
 * segments and return the first time/point its path enters `sphere`, or
 * `null` if it never does within the window. Sampling the arc as segments
 * keeps the test exact per segment (the projectile is smooth, so a modest
 * `steps` resolves the contact time closely).
 */
export function findProjectileSphereHit(
  projectile: IAutoMovieProjectile,
  sphere: IAutoMovieSphere,
  tMax: number,
  steps: number = 120,
): IAutoMovieHit | null {
  /*
   * March a IAutoMovieProjectile over `[0, tMax]` in `steps` straight
   * segments and return the first time/point its path enters `sphere`, or `null`
   * if it never does within the window. Sampling the arc as segments keeps the
   * test exact per segment (the projectile is smooth, so a modest `steps`
   * resolves the contact time closely).
   */
  if (tMax <= 0)
    throw new RangeError(`projectile hit tMax must be > 0, but was ${tMax}`);
  if (steps < 1)
    throw new RangeError(`projectile hit steps must be >= 1, but was ${steps}`);

  const at: (t: number) => IAutoMovieProjectileState =
    AutoMovieEngineAir.prepareProjectile(projectile);
  const dt: number = tMax / steps;
  const segment = prepareProjectileSegmentSphere(sphere.center, sphere.radius);
  let prev: IAutoMovieVector3 = at(0).position;
  for (let i: number = 1; i <= steps; ++i) {
    const t: number = i * dt;
    const cur: IAutoMovieVector3 = at(t).position;
    const s: number | null = segment(prev, cur);
    if (s !== null)
      return {
        time: (i - 1) * dt + s * dt,
        point: AutoMovieEngineVector3.prepareLerp(prev, cur)(s),
      };
    prev = cur;
  }
  return null;
}
