import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The inverse right Jacobian of the rotation exponential applied to a vector:
 * the tangent rate at `phi` whose exponential turns with body angular velocity
 * `rate` (J. Sola, J. Deray and D. Atchuthan, "A micro Lie theory for state
 * estimation in robotics", 2018, eq. 145).
 */
export function inverseRightJacobian(
  phi: IAutoMovieVector3,
  rate: IAutoMovieVector3,
): IAutoMovieVector3 {
  const angle: number = Math.hypot(phi.x, phi.y, phi.z);
  const once: IAutoMovieVector3 = AutoMovieEngineVector3.cross(phi, rate);
  const twice: IAutoMovieVector3 = AutoMovieEngineVector3.cross(phi, once);
  const second: number =
    angle < 1e-4
      ? 1 / 12 + (angle * angle) / 720
      : 1 / (angle * angle) -
        (1 + Math.cos(angle)) / (2 * angle * Math.sin(angle));
  return {
    x: rate.x + once.x / 2 + second * twice.x,
    y: rate.y + once.y / 2 + second * twice.y,
    z: rate.z + once.z / 2 + second * twice.z,
  };
}
