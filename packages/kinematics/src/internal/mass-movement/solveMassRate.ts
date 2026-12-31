import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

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
  target: IAutoMovieVector3,
  still: IAutoMovieVector3,
  columns: readonly (readonly [axis: IAutoMovieVector3, answer: IAutoMovieVector3])[],
  seconds: number,
): IAutoMovieVector3 | null {
  const miss: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(target, still);
  const size: number = columns.reduce(
    (sum, [, one]) => sum + AutoMovieGeometryVector3.dot(one, one),
    0,
  );
  if (Math.sqrt(size) < DEAF * seconds) return null;
  const [first, second] = columns;
  const turn: number = second ? AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(first![1], second[1])) : 0;
  if (second && turn > FLAT * size) {
    const [one, other]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [first![1], second[1]];
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(one, other);
    return AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.scale(first![0], AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(miss, other), up) / (turn * turn)),
      second[0],
      AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(one, miss), up) / (turn * turn),
    );
  }
  return columns.reduce<IAutoMovieVector3>(
    (sum, [axis, one]) => AutoMovieGeometryVector3.addScaled(sum, axis, AutoMovieGeometryVector3.dot(one, miss) / size),
    { x: 0, y: 0, z: 0 },
  );
}

/** Part of the squared size of the answer below which two columns run along each other. */
const FLAT: number = 1e-9;

/** Part of the time of a run below which its end does not answer to its first speed. */
const DEAF: number = 0.1;
