import type { IAutoMovieSteerCrowd } from "@automovie/interface";

import type { ISteerCrowdContactAcceleration } from "./prepare-steer-crowd-contact/ISteerCrowdContactAcceleration";
import type { ISteerCrowdContactLaw as IPrepareSteerCrowdContactSteerCrowdContactLaw } from "./prepare-steer-crowd-contact/ISteerCrowdContactLaw";

/**
 * Prepare mass-normalized compression and sliding response for planar discs.
 *
 * Helbing, Farkas and Vicsek (2000), arXiv:cond-mat/0009448v1, eqs. (2) and (3).
 * The caller supplies positive penetration, an outward unit normal and
 * velocity relative to the contacted body. The tangent's sign cancels.
 */
export function prepareSteerCrowdContact({
  body,
  friction,
  speed,
}: IAutoMovieSteerCrowd.IPanic): IPrepareSteerCrowdContactSteerCrowdContactLaw {
  if (body < 0 || friction < 0 || speed <= 0)
    throw new Error(
      "steerAutoMovieCrowd: contact requires nonnegative body and friction coefficients and positive speed",
    );
  if (body === 0 && friction === 0) return { speed };
  return {
    speed,
    acceleration: (
      depth: number,
      nx: number,
      nz: number,
      ux: number,
      uz: number,
    ): ISteerCrowdContactAcceleration => {
      const normal: number = body * depth;
      const tx: number = -nz;
      const tz: number = nx;
      const slide: number = -friction * depth * (ux * tx + uz * tz);
      return { x: normal * nx + slide * tx, z: normal * nz + slide * tz };
    },
  };
}
