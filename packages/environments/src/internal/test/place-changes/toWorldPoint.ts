import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { rotatePoint } from "./rotatePoint";

/** A point of a frame in the world. */
export function toWorldPoint(
  { position, rotation }: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const turned: IAutoMovieVector3 = rotatePoint(rotation, point);
  return {
    x: position.x + turned.x,
    y: position.y + turned.y,
    z: position.z + turned.z,
  };
}
