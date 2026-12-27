import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * Find the first speed with which a run whose forces are known gets to a place.
 *
 * The place at the end is a straight function of that speed. Where only one direction answers to
 * it, as on an axle, it is the least speed that comes nearest.
 *
 * @param still The place without any first speed.
 * @param columns By what each axis moves the place per metre and second, with the axis.
 * @param seconds Length of the run.
 * @returns `null` where the end hardly answers, as after a whole swing.
 */
export function solveMassRate(
  target: Vector,
  still: Vector,
  columns: readonly (readonly [axis: Vector, answer: Vector])[],
  seconds: number,
): Vector | null {
  const miss: Vector = V.subtract(target, still);
  const size: number = columns.reduce(
    (sum, [, one]) => sum + V.dot(one, one),
    0,
  );
  if (Math.sqrt(size) < DEAF * seconds) return null;
  const [first, second] = columns;
  const turn: number = second ? V.length(V.cross(first![1], second[1])) : 0;
  if (second && turn > FLAT * size) {
    const [one, other]: readonly [Vector, Vector] = [first![1], second[1]];
    const up: Vector = V.cross(one, other);
    return V.addScaled(
      V.scale(first![0], V.dot(V.cross(miss, other), up) / (turn * turn)),
      second[0],
      V.dot(V.cross(one, miss), up) / (turn * turn),
    );
  }
  return columns.reduce<Vector>(
    (sum, [axis, one]) => V.addScaled(sum, axis, V.dot(one, miss) / size),
    { x: 0, y: 0, z: 0 },
  );
}

/** Part of the squared size of the answer below which two columns run along each other. */
const FLAT: number = 1e-9;

/** Part of the time of a run below which its end does not answer to its first speed. */
const DEAF: number = 0.1;
