import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { joinClipNumbers } from "./joinClipNumbers";

/**
 * The attitude at `at` seconds behind one on the way to the next one: the cubics of its
 * four numbers, brought to unit length. A played motion holds an attitude in this form.
 *
 * @param fromSpeed Its turning speed there in the axes that it is stated in, radians per second.
 */
export function joinClipTurns(
  from: IAutoMovieQuaternion,
  fromSpeed: IAutoMovieVector3,
  to: IAutoMovieQuaternion,
  toSpeed: IAutoMovieVector3,
  seconds: number,
  at: number,
): IAutoMovieQuaternion {
  const sign: number = Q.dot(from, to) < 0 ? -1 : 1;
  const end: IAutoMovieQuaternion = {
    x: sign * to.x,
    y: sign * to.y,
    z: sign * to.z,
    w: sign * to.w,
  };
  return Q.normalize(
    quaternionAt(
      joinClipNumbers(
        row(from),
        rate(from, fromSpeed),
        row(end),
        rate(end, toSpeed),
        seconds,
        at,
      ),
      0,
    ),
  );
}

function row({ x, y, z, w }: IAutoMovieQuaternion): Float64Array {
  return Float64Array.of(x, y, z, w);
}

/** Half of the product of the turning speed and the attitude. */
function rate(
  turn: IAutoMovieQuaternion,
  speed: IAutoMovieVector3,
): Float64Array {
  return row(Q.multiply({ ...V.scale(speed, 0.5), w: 0 }, turn));
}
