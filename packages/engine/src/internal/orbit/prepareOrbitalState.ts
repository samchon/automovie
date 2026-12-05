import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionOrbit } from "../../motion/AutoMovieEngineMotionOrbit";
import type { IOrbitalPerifocal } from "./IOrbitalPerifocal";

/** Prepare world position and velocity by true anomaly using poliastro 21fd771's rv_pqw (MIT). */

export function prepareOrbitalState(
  mu: number,
  p: number,
  ecc: number,
  axes: IOrbitalPerifocal,
): (nu: number) => AutoMovieEngineMotionOrbit.IState {
  const v: number = Math.sqrt(mu / p);
  const back: number = -v;
  return (nu: number): AutoMovieEngineMotionOrbit.IState => {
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
