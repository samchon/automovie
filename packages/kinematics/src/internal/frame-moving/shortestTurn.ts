import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { turnBetween } from "./turnBetween";

/** The turn of at most half a circle from one attitude to another one, radians, whatever their signs. */
export function shortestTurn(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const isFar: boolean = AutoMovieGeometryQuaternion.dot(from, to) < 0;
  return turnBetween(
    from,
    isFar ? { x: -to.x, y: -to.y, z: -to.z, w: -to.w } : to,
  );
}
