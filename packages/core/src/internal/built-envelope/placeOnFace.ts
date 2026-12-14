import type {
  IAutoMovieBoundaryFace,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";

/*
 * Place a point of a face's planar outline in world space.
 */
export function placeOnFace(
  face: IAutoMovieBoundaryFace,
  point: IAutoMoviePlanarPoint,
): IAutoMovieVector3 {
  return add(
    face.origin,
    rotateVector(face.rotation, {
      x: point.x,
      y: point.y,
      z: 0,
    }),
  );
}
