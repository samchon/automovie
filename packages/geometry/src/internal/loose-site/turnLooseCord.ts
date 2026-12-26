import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

interface ICordTurn {
  turn(): IAutoMovieQuaternion;
  spin(rate: IAutoMovieVector3, body: IAutoMovieVector3): IAutoMovieVector3;
}

/**
 * The least turn from where a body would carry the direction of a cord to where the cord
 * points, and the turning speed of what is turned by it.
 *
 * With `a` the carried direction and `g` that of the cord, both of length 1, the turning
 * speed is `g x g' + s g` with `s = ((a + g) · w - (a x g) · g') / (1 + a · g)`, where `w` is
 * the turning speed of the body.
 *
 * @param carried The direction at rest in the world, turned with the body.
 * @param along Now, of any length.
 * @returns `null` for a cord without a direction or one that points straight back.
 */
export function turnLooseCord(
  carried: IAutoMovieVector3,
  along: IAutoMovieVector3,
): ICordTurn | null {
  const { add, addScaled, cross, dot, scale }: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
  const [rest, length]: readonly [number, number] = [
    Math.sqrt(dot(carried, carried)),
    Math.sqrt(dot(along, along)),
  ];
  if (rest === 0 || length === 0) return null;
  const from: IAutoMovieVector3 = scale(carried, 1 / rest);
  const goal: IAutoMovieVector3 = scale(along, 1 / length);
  const middle: IAutoMovieVector3 = add(from, goal);
  const size: number = Math.sqrt(dot(middle, middle));
  if (size < UNSETTLED) return null;
  const axis: IAutoMovieVector3 = cross(from, goal);
  const divisor: number = 1 + dot(from, goal);
  return {
    turn(): IAutoMovieQuaternion {
      const half: IAutoMovieVector3 = cross(from, scale(middle, 1 / size));
      return { x: half.x, y: half.y, z: half.z, w: size / 2 };
    },
    spin(rate: IAutoMovieVector3, body: IAutoMovieVector3): IAutoMovieVector3 {
      const change: IAutoMovieVector3 = scale(
        addScaled(rate, goal, -dot(goal, rate)),
        1 / length,
      );
      const about: number = (dot(middle, body) - dot(axis, change)) / divisor;
      return addScaled(cross(goal, change), goal, about);
    },
  };
}

/** Sine below which the least turn has no axis that rounding does not choose. It would turn a million times as fast as the cord. */
const UNSETTLED: number = 1e-6;
