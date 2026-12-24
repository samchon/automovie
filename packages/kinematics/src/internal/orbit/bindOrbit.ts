import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type { prepareOrbit } from "./prepareOrbit";
import { prepareTrueOrbitalAnomaly } from "./prepareTrueOrbitalAnomaly";

/** Point +Z along velocity and +Y along angular momentum. */
export function bindOrbit(plan: NonNullable<ReturnType<typeof prepareOrbit>>) {
  const { epoch, mu, p, e, nu, mean, motion, speed, period, axes: { periapsis, quadrature, normal } } = plan;
  const solve = e === 0 ? undefined : prepareTrueOrbitalAnomaly(e);
  const momentum = p * speed;
  function sample(time: number) {
    const m = mean + motion * ((time - epoch) % period);
    const angle = time <= epoch ? nu : solve ? solve(m) : m;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const r = p / (1 + e * cos);
    const position = V.addScaled(
      V.scale(periapsis, r * cos),
      quadrature,
      r * sin,
    );
    const velocity = V.addScaled(
      V.scale(periapsis, -speed * sin),
      quadrature,
      speed * (e + cos),
    );
    const v = V.length(velocity);
    const ahead = V.scale(velocity, 1 / v);
    const rotation = M.quaternionFromBasis(
      V.cross(normal, ahead),
      normal,
      ahead,
    );
    return { transform: { position, rotation }, velocity, r, v };
  }
  return {
    root: (time: number) => sample(time).transform,
    rate(time: number) {
      const { transform, velocity, r, v } = sample(time);
      // |v cross a| / |v|² with constant specific angular momentum.
      const gravity = mu / r / r;
      return { transform, velocity, acceleration: V.scale(transform.position, -gravity / r),
        angularVelocity: V.scale(normal, gravity / v * (momentum / r / v)) };
    },
  };
}
