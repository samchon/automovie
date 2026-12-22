import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/** Keep the heading of an attitude alone. */
export function levelHeading(rotation: IAutoMovieQuaternion): IAutoMovieQuaternion {
  const { x, z }: IAutoMovieVector3 = V.horizontal(Q.rotateVector(rotation, { x: 0, y: 0, z: 1 }));
  return Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(Math.atan2(x, z) / Q.DEG2RAD);
}
