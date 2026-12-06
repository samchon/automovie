import type { IHit as ISteerAutoMovieCrowdGeometryHit } from "../crowd-motion/steer-auto-movie-crowd-geometry/IHit";

import type { IPush } from "./IPush";
import { AutoMovieEngineMotionCrowd } from "../../motion/AutoMovieEngineMotionCrowd";

/**
 * A reader of the anticipatory push of one predicted contact, null where the
 * contact pushes nothing.
 */
export function preparePush(
  horizon: number,
): (hit: ISteerAutoMovieCrowdGeometryHit | null) => IPush | null {
  const slope: number = 1 / horizon;
  return (hit: ISteerAutoMovieCrowdGeometryHit | null): IPush | null => {
    if (hit === null) return null;
    const { time, nx, nz, ux, uz }: ISteerAutoMovieCrowdGeometryHit = hit;
    // A present overlap is a time to collision of zero, the energy's singularity: the pair is pushed apart at the cap, as the power law's reference implementation treats a collision.
    if (time === 0) return { x: AutoMovieEngineMotionCrowd.CAP * nx, z: AutoMovieEngineMotionCrowd.CAP * nz };
    // The law is cut at its horizon: a contact predicted later than `horizon` pushes nothing.
    if (time > horizon) return null;
    const closing: number = -(nx * ux + nz * uz);
    if (closing <= 1e-9) return null;
    const tt: number = Math.max(time, 1e-3);
    const size: number = Math.min(
      AutoMovieEngineMotionCrowd.CAP,
      (AutoMovieEngineMotionCrowd.K * Math.exp(-tt / horizon) * (2 / tt + slope)) / (tt * tt * closing),
    );
    return { x: size * nx, z: size * nz };
  };
}
