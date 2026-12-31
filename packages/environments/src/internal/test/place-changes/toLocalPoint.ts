import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { rotatePoint } from "./rotatePoint";

/** A world point as a frame sees it. */
export function toLocalPoint(
  { position, rotation: { x, y, z, w } }: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return rotatePoint(
    { x: -x, y: -y, z: -z, w },
    {
      x: point.x - position.x,
      y: point.y - position.y,
      z: point.z - position.z,
    },
  );
}
