import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IOrbitalElements } from "./IOrbitalElements";
import { prepareTrueAnomalyOfEccentric } from "./prepareTrueAnomalyOfEccentric";
import { prepareTrueAnomalyOfHyperbolic } from "./prepareTrueAnomalyOfHyperbolic";

/**
 * Read classical elements from a world state.
 *
 * Uses poliastro 21fd771's rv2coe (MIT) and its circular and equatorial
 * tolerance, 1e-8.
 */

export function prepareOrbitalElements(
  mu: number,
): (position: IAutoMovieVector3, velocity: IAutoMovieVector3) => IOrbitalElements {
  const tol: number = 1e-8;
  const inverse: number = 1 / mu;
  const turn: number = 2 * Math.PI;
  return (
    position: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): IOrbitalElements => {
    const r: IAutoMovieVector3 = standard(position);
    const v: IAutoMovieVector3 = standard(velocity);
    const h: IAutoMovieVector3 = AutoMovieEngineVector3.cross(r, v);
    const n: IAutoMovieVector3 = { x: -h.y, y: h.x, z: 0 };
    const rNorm: number = AutoMovieEngineVector3.length(r);
    const hNorm: number = AutoMovieEngineVector3.length(h);
    const rv: number = AutoMovieEngineVector3.dot(r, v);
    const vv: number = AutoMovieEngineVector3.dot(v, v);
    const e: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(r, vv - mu / rNorm),
        AutoMovieEngineVector3.scale(v, rv),
      ),
      inverse,
    );
    const ecc: number = AutoMovieEngineVector3.length(e);
    const p: number = (hNorm * hNorm) / mu;
    const inc: number = Math.atan2(Math.hypot(h.x, h.y), h.z);
    const circular: boolean = ecc < tol;
    const equatorial: boolean = Math.min(inc, Math.PI - inc) < tol;
    let raan: number;
    let argp: number;
    let nu: number;
    if (equatorial && !circular) {
      raan = 0;
      argp = AutoMovieEngineMath.positiveModulo(Math.atan2(h.z < 0 ? -e.y : e.y, e.x), turn);
      nu = Math.atan2(
        AutoMovieEngineVector3.dot(h, AutoMovieEngineVector3.cross(e, r)) /
          hNorm,
        AutoMovieEngineVector3.dot(r, e),
      );
    } else if (!equatorial && circular) {
      raan = AutoMovieEngineMath.positiveModulo(Math.atan2(n.y, n.x), turn);
      argp = 0;
      nu = Math.atan2(
        AutoMovieEngineVector3.dot(r, AutoMovieEngineVector3.cross(h, n)) /
          hNorm,
        AutoMovieEngineVector3.dot(r, n),
      );
    } else if (equatorial && circular) {
      raan = 0;
      argp = 0;
      nu = AutoMovieEngineMath.positiveModulo(Math.atan2(h.z < 0 ? -r.y : r.y, r.x), turn);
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
      raan = AutoMovieEngineMath.positiveModulo(Math.atan2(n.y, n.x), turn);
      const px: number = AutoMovieEngineVector3.dot(r, n);
      const py: number =
        AutoMovieEngineVector3.dot(r, AutoMovieEngineVector3.cross(h, n)) /
        hNorm;
      argp = AutoMovieEngineMath.positiveModulo(Math.atan2(py, px) - nu, turn);
    }
    return {
      p,
      ecc,
      inc,
      raan,
      argp,
      nu: AutoMovieEngineMath.positiveModulo(nu + Math.PI, turn) - Math.PI,
    };
  };
}

function standard(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: v.z, y: v.x, z: v.y };
}
