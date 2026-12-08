import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicle,
} from "@automovie/interface";

/**
 * Prepare the lean's roll acceleration, radians per second squared, in closed form.
 *
 * The knife-edge lean is `θ = atan(u)`, `u = v² κ / g`. With the trajectory's
 * speed `v`, acceleration `a`, jerk `j`, curvature `κ` and its rates along the
 * path `κs` and `κss`, `u' = (2 v a κ + v³ κs) / g` and `u'' = (2 a² κ + 2 v j
 * κ + 5 v² a κs + v⁴ κss) / g`, so `θ'' = u'' / (1 + u²) − 2 u u'² / (1 +
 * u²)²`. A tyre of crown `t` adds `δ = asin(c sin θ)`, `c = t / (h − t)`
 * (`AutoMovieEngineMotionVehicle.lean`), so `φ'' = θ'' (1 + δθ) + θ'² δθθ`
 * with `δθ = c cos θ / √(1 − c² sin² θ)` and `δθθ = c (c² − 1) sin θ / (1 −
 * c² sin² θ)^(3/2)`. `sign` flips the curvature on a reversed stretch.
 */
export function prepareRoll(
  tyre: IAutoMovieMotionVehicle.ITyre | undefined,
): (state: IAutoMovieMotionTrajectory.IState, sign: number) => number {
  const g: number = AutoMovieEngineGravity.STANDARD;
  const c: number | undefined =
    tyre === undefined ? undefined : tyre.crown / (tyre.height - tyre.crown);
  return (state: IAutoMovieMotionTrajectory.IState, sign: number): number => {
    const { speed: v, acceleration: a, jerk: j } = state;
    const k: number = sign * state.curvature;
    const ks: number = sign * state.curvatureRate;
    const kss: number = sign * state.curvatureSecond;
    const u: number = (v * v * k) / g;
    const u1: number = (2 * v * a * k + v * v * v * ks) / g;
    const u2: number =
      (2 * a * a * k +
        2 * v * j * k +
        5 * v * v * a * ks +
        v * v * v * v * kss) /
      g;
    const w: number = 1 + u * u;
    const theta1: number = u1 / w;
    const theta2: number = u2 / w - (2 * u * u1 * u1) / (w * w);
    if (c === undefined) return theta2;
    const theta: number = Math.atan(u);
    const s: number = Math.sin(theta);
    const root: number = 1 - c * c * s * s;
    const first: number = (c * Math.cos(theta)) / Math.sqrt(root);
    const second: number = (c * (c * c - 1) * s) / (root * Math.sqrt(root));
    return theta2 * (1 + first) + theta1 * theta1 * second;
  };
}
