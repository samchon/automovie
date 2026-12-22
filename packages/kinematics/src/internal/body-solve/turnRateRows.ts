import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * The rows that read the rate of a rotation vector from a world angular
 * velocity: the inverse left Jacobian of SO(3).
 *
 * `I - [v] / 2 + (1 / t^2 - (1 + cos t) / (2 t sin t)) [v]^2`, as `Jlog3` of
 * Pinocchio writes it for the right one (`stack-of-tasks/pinocchio@b4a22836a5`,
 * BSD-2-Clause, `spatial/explog.hpp`).
 */
export function turnRateRows(v: Vector): readonly [Vector, Vector, Vector] {
  const square: number = v.x * v.x + v.y * v.y + v.z * v.z;
  const angle: number = Math.sqrt(square);
  // Its series at zero is 1/12 + t^2 / 720, exact to rounding below a hundredth.
  const k: number = angle < 0.01 ? 1 / 12 + square / 720
    : 1 / square - (1 + Math.cos(angle)) / (2 * angle * Math.sin(angle));
  return [
    { x: 1 - k * (v.y * v.y + v.z * v.z), y: v.z / 2 + k * v.x * v.y, z: -v.y / 2 + k * v.x * v.z },
    { x: -v.z / 2 + k * v.x * v.y, y: 1 - k * (v.x * v.x + v.z * v.z), z: v.x / 2 + k * v.y * v.z },
    { x: v.y / 2 + k * v.x * v.z, y: -v.x / 2 + k * v.y * v.z, z: 1 - k * (v.x * v.x + v.y * v.y) },
  ];
}
