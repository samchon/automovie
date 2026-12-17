import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";

/**
 * Prepare a coast against quadratic drag along its own line, `dv/dt = -k
 * v^2`, in closed form: `v(t) = v0 / (1 + k v0 t)` and `x(t) = ln(1 + k v0 t)
 * / k`, the travel of a swimmer's glide or a ball through air without gravity
 * (separation of variables; e.g. Taylor, Classical Mechanics, 2.4).
 */
export function ballisticPrepareDragCoast(
  speed: number,
  k: number,
): (t: number) => AutoMovieCoreMotionBallistic.ICoast {
  if (k === 0)
    return (t: number): AutoMovieCoreMotionBallistic.ICoast => ({ speed, distance: speed * t });
  const rate: number = k * speed;
  return (t: number): AutoMovieCoreMotionBallistic.ICoast => {
    const spread: number = 1 + rate * t;
    return { speed: speed / spread, distance: Math.log(spread) / k };
  };
}
