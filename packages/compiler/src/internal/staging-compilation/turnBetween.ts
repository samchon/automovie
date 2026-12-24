import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The turn from one attitude to another one, radians, up to a full circle by their signs. */
export function turnBetween(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const { x, y, z, w }: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    to,
    AutoMovieGeometryQuaternion.inverse(from),
  );
  const size: number = AutoMovieGeometryVector3.length({ x, y, z });
  return size === 0
    ? { x: 0, y: 0, z: 0 }
    : AutoMovieGeometryVector3.scale(
        { x, y, z },
        (2 * AutoMovieGeometryMath.atan2(size, w)) / size,
      );
}
