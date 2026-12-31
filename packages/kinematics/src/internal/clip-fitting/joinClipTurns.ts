import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareClipInterpolation } from "./prepareClipInterpolation";

/**
 * Prepare the attitude on one key pair from the component cubics of its
 * four numbers, brought to unit length. A played motion holds an attitude in this form.
 *
 * @param fromSpeed Its turning speed there in the axes that it is stated in, radians per second.
 */
export function joinClipTurns(
  from: IAutoMovieQuaternion,
  fromSpeed: IAutoMovieVector3,
  to: IAutoMovieQuaternion,
  toSpeed: IAutoMovieVector3,
): (read: ReturnType<typeof prepareClipInterpolation>) => IAutoMovieQuaternion {
  const sign: number = AutoMovieGeometryQuaternion.dot(from, to) < 0 ? -1 : 1;
  const end: IAutoMovieQuaternion = {
    x: sign * to.x,
    y: sign * to.y,
    z: sign * to.z,
    w: sign * to.w,
  };
  const left = rate(from, fromSpeed);
  const right = rate(end, toSpeed);
  return (read) => AutoMovieGeometryQuaternion.normalize({
    x: read(from.x, left.x, end.x, right.x),
    y: read(from.y, left.y, end.y, right.y),
    z: read(from.z, left.z, end.z, right.z),
    w: read(from.w, left.w, end.w, right.w),
  });
}

/** Half of the product of the turning speed and the attitude. */
function rate(
  turn: IAutoMovieQuaternion,
  speed: IAutoMovieVector3,
): IAutoMovieQuaternion {
  return AutoMovieGeometryQuaternion.multiply({ ...AutoMovieGeometryVector3.scale(speed, 0.5), w: 0 }, turn);
}
