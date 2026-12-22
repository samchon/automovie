import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/** The shortest turn from one world attitude to another, radians about its world axis. */
export function turnBetween(from: IAutoMovieQuaternion, to: IAutoMovieQuaternion): IAutoMovieVector3 {
  const { x, y, z, w }: IAutoMovieQuaternion = Q.multiply(to, Q.inverse(from));
  const sine: number = Math.hypot(x, y, z);
  if (!(sine > 0)) return { x: 0, y: 0, z: 0 };
  const angle: number = 2 * Math.atan2(sine, Math.abs(w));
  return V.scale({ x, y, z }, (w < 0 ? -angle : angle) / sine);
}
