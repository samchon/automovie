import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelNumbers } from "./ILevelNumbers";

/** Write the cubic with these values and rates at both ends of a length of time. */
export function fitLevelCubic(
  from: Vector,
  rate: Vector,
  to: Vector,
  faster: Vector,
  length: number,
): ILevelNumbers {
  function fit(axis: "x" | "y" | "z"): number[] {
    const [a, u, b, v]: readonly [number, number, number, number] = [
      from[axis],
      rate[axis],
      to[axis],
      faster[axis],
    ];
    const mean: number = (b - a) / length;
    return [
      a,
      u,
      (3 * mean - 2 * u - v) / length,
      (u + v - 2 * mean) / (length * length),
      0,
      0,
    ];
  }
  return { x: fit("x"), y: fit("y"), z: fit("z") };
}
