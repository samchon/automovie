import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { orbitAnomaly } from "./orbitAnomaly";

/*
 * A two-body conic between its classical elements and a position and
 * velocity, in world axes.
 *
 * Ported from poliastro 21fd771 (MIT), `src/poliastro/core/elements.py`
 * (`rv_pqw`, `coe_rotation_matrix`, `coe2rv`, `rv2coe`). poliastro's
 * reference frame has its pole on +z and measures the node from +x toward
 * +y; the world's pole is +Y and its node runs from +Z toward +X, so a
 * poliastro (x, y, z) is the world's (Z, X, Y), which keeps the frame
 * right-handed.
 */
export namespace orbitConic {
  /*
   * Classical elements, radians: the semi-latus rectum `p`, metres, the
   * eccentricity, the inclination, the ascending node, the argument of
   * periapsis and the true anomaly.
   */
  export interface IElements {
    p: number;
    ecc: number;
    inc: number;
    raan: number;
    argp: number;
    nu: number;
  }

  /*
   * The perifocal axes in world axes: `periapsis` toward the periapsis,
   * `quadrature` 90 degrees ahead of it in the motion's sense, `normal` along
   * the angular momentum. `coe_rotation_matrix` is Rz(raan) Rx(inc)
   * Rz(argp), and these are its columns.
   */
  export interface IPerifocal {
    periapsis: IAutoMovieVector3;
    quadrature: IAutoMovieVector3;
    normal: IAutoMovieVector3;
  }

  export function perifocal(
    inc: number,
    raan: number,
    argp: number,
  ): IPerifocal {
    const ci: number = Math.cos(inc);
    const si: number = Math.sin(inc);
    const co: number = Math.cos(raan);
    const so: number = Math.sin(raan);
    const cw: number = Math.cos(argp);
    const sw: number = Math.sin(argp);
    return {
      periapsis: world(co * cw - so * sw * ci, so * cw + co * sw * ci, sw * si),
      quadrature: world(
        -co * sw - so * cw * ci,
        -so * sw + co * cw * ci,
        cw * si,
      ),
      normal: world(so * si, -co * si, ci),
    };
  }

  /*
   * A position and velocity, world metres and metres per second.
   */
  export interface IState {
    position: IAutoMovieVector3;
    velocity: IAutoMovieVector3;
  }

  /*
   * The position and velocity at a true anomaly, `rv_pqw` turned by the
   * perifocal axes.
   */
  export function prepareState(
    mu: number,
    p: number,
    ecc: number,
    axes: IPerifocal,
  ): (nu: number) => IState {
    const v: number = Math.sqrt(mu / p);
    const back: number = -v;
    return (nu: number): IState => {
      const c: number = Math.cos(nu);
      const s: number = Math.sin(nu);
      const r: number = p / (1 + ecc * c);
      return {
        position: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(axes.periapsis, r * c),
          AutoMovieEngineVector3.scale(axes.quadrature, r * s),
        ),
        velocity: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(axes.periapsis, back * s),
          AutoMovieEngineVector3.scale(axes.quadrature, v * (ecc + c)),
        ),
      };
    };
  }

  /*
   * The elements of a position and velocity, `rv2coe` with its tolerance of
   * 1e-8 for a circular or an equatorial orbit: a circular orbit measures its
   * anomaly from the node (the argument of latitude), an equatorial one from
   * +Z (the longitude of periapsis), and one both from +Z (the true
   * longitude).
   */
  export function prepareElements(
    mu: number,
  ): (position: IAutoMovieVector3, velocity: IAutoMovieVector3) => IElements {
    const tol: number = 1e-8;
    const inverse: number = 1 / mu;
    const turn: number = 2 * Math.PI;
    return (
      position: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
    ): IElements => {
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
          nu = orbitAnomaly.prepareTrueAnomalyOfEccentric(ecc)(
            Math.atan2(eSe, eCe),
          );
        } else {
          const eSh: number = rv / Math.sqrt(-ka);
          const eCh: number = (rNorm * vv) / mu - 1;
          nu = orbitAnomaly.prepareTrueAnomalyOfHyperbolic(ecc)(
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
}

/*
 * A poliastro vector in world axes.
 */
function world(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x: y, y: z, z: x };
}

/*
 * A world vector in poliastro's axes.
 */
function standard(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: v.z, y: v.x, z: v.y };
}
