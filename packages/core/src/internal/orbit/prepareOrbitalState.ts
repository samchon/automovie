import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionOrbit } from "../../motion/trajectory/AutoMovieCoreMotionOrbit";
import type { IOrbitalPerifocal } from "./IOrbitalPerifocal";

/** Prepare world position and velocity by true anomaly using poliastro 21fd771's rv_pqw (MIT). */

export function prepareOrbitalState(
  mu: number,
  p: number,
  ecc: number,
  axes: IOrbitalPerifocal,
): (nu: number) => AutoMovieCoreMotionOrbit.IState {
  const v: number = Math.sqrt(mu / p);
  const back: number = -v;
  return (nu: number): AutoMovieCoreMotionOrbit.IState => {
    const c: number = Math.cos(nu);
    const s: number = Math.sin(nu);
    const r: number = p / (1 + ecc * c);
    return {
      position: AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(axes.periapsis, r * c),
        AutoMovieCoreVector3.scale(axes.quadrature, r * s),
      ),
      velocity: AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(axes.periapsis, back * s),
        AutoMovieCoreVector3.scale(axes.quadrature, v * (ecc + c)),
      ),
    };
  };
}
