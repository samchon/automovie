import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * The angular velocity of a rotation vector that changes at a rate, both in
 * radians: the left Jacobian of SO(3).
 *
 * `I + (1 - cos t) / t^2 [v] + (t - sin t) / t^3 [v]^2`, whose inverse
 * `turnRateRows` reads.
 */
export function turnRate(turn: Vector, rate: Vector): Vector {
  const angle: number = V.length(turn);
  const once: Vector = V.cross(turn, rate), twice: Vector = V.cross(turn, once);
  const half: number = angle === 0 ? 0.5 : Math.sin(angle / 2) / angle;
  const third: number = angle < 0.01 ? 1 / 6 - angle * angle / 120 : (angle - Math.sin(angle)) / (angle * angle * angle);
  return V.add(rate, V.add(V.scale(once, 2 * half * half), V.scale(twice, third)));
}
