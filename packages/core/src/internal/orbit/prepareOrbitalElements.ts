import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IOrbitalElements } from "./IOrbitalElements";
import { prepareTrueAnomalyOfEccentric } from "./prepareTrueAnomalyOfEccentric";
import { prepareTrueAnomalyOfHyperbolic } from "./prepareTrueAnomalyOfHyperbolic";
import { standardOrbitalAxes } from "./standardOrbitalAxes";

/**
 * Read classical elements from a world state.
 *
 * Uses poliastro 21fd771's rv2coe (MIT) and its circular and equatorial
 * tolerance, 1e-8.
 */

export function prepareOrbitalElements(
  mu: number,
): (
  position: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
) => IOrbitalElements {
  const tol: number = 1e-8;
  const inverse: number = 1 / mu;
  const turn: number = 2 * Math.PI;
  return (
    position: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): IOrbitalElements => {
    const r: IAutoMovieVector3 = standardOrbitalAxes(position);
    const v: IAutoMovieVector3 = standardOrbitalAxes(velocity);
    const h: IAutoMovieVector3 = AutoMovieCoreVector3.cross(r, v);
    const n: IAutoMovieVector3 = { x: -h.y, y: h.x, z: 0 };
    const rNorm: number = AutoMovieCoreVector3.length(r);
    const hNorm: number = AutoMovieCoreVector3.length(h);
    const rv: number = AutoMovieCoreVector3.dot(r, v);
    const vv: number = AutoMovieCoreVector3.dot(v, v);
    const e: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.subtract(
        AutoMovieCoreVector3.scale(r, vv - mu / rNorm),
        AutoMovieCoreVector3.scale(v, rv),
      ),
      inverse,
    );
    const ecc: number = AutoMovieCoreVector3.length(e);
    const p: number = (hNorm * hNorm) / mu;
    const inc: number = Math.atan2(Math.hypot(h.x, h.y), h.z);
    const circular: boolean = ecc < tol;
    const equatorial: boolean = Math.min(inc, Math.PI - inc) < tol;
    let raan: number;
    let argp: number;
    let nu: number;
    if (equatorial && !circular) {
      raan = 0;
      argp =
        AutoMovieCoreMath.positiveModulo(Math.atan2(h.z < 0 ? -e.y : e.y, e.x), turn);
      nu = Math.atan2(
        AutoMovieCoreVector3.dot(h, AutoMovieCoreVector3.cross(e, r)) /
          hNorm,
        AutoMovieCoreVector3.dot(r, e),
      );
    } else if (!equatorial && circular) {
      raan = AutoMovieCoreMath.positiveModulo(Math.atan2(n.y, n.x), turn);
      argp = 0;
      nu = Math.atan2(
        AutoMovieCoreVector3.dot(r, AutoMovieCoreVector3.cross(h, n)) /
          hNorm,
        AutoMovieCoreVector3.dot(r, n),
      );
    } else if (equatorial && circular) {
      raan = 0;
      argp = 0;
      nu =
        AutoMovieCoreMath.positiveModulo(Math.atan2(h.z < 0 ? -r.y : r.y, r.x), turn);
    } else {
      const a: number = p / (1 - ecc * ecc);
      const ka: number = mu * a;
      if (a > 0) {
        const eSe: number = rv / Math.sqrt(ka);
        const eCe: number = (rNorm * vv) / mu - 1;
        nu = prepareTrueAnomalyOfEccentric(ecc)(
          Math.atan2(eSe, eCe),
        );
      } else {
        const eSh: number = rv / Math.sqrt(-ka);
        const eCh: number = (rNorm * vv) / mu - 1;
        nu = prepareTrueAnomalyOfHyperbolic(ecc)(
          Math.log((eCh + eSh) / (eCh - eSh)) / 2,
        );
      }
      raan = AutoMovieCoreMath.positiveModulo(Math.atan2(n.y, n.x), turn);
      const px: number = AutoMovieCoreVector3.dot(r, n);
      const py: number =
        AutoMovieCoreVector3.dot(r, AutoMovieCoreVector3.cross(h, n)) /
        hNorm;
      argp = AutoMovieCoreMath.positiveModulo(Math.atan2(py, px) - nu, turn);
    }
    return {
      p,
      ecc,
      inc,
      raan,
      argp,
      nu: AutoMovieCoreMath.positiveModulo(nu + Math.PI, turn) - Math.PI,
    };
  };
}
