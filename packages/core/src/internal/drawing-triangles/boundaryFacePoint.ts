import type {
  IAutoMovieBoundaryFace,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { add as addVector3 } from "../vectors/vector3/add";

export function boundaryFacePoint(
  face: IAutoMovieBoundaryFace,
  point: IAutoMoviePlanarPoint,
  depth: number = 0,
): IAutoMovieVector3 {
  return addVector3(
    face.origin,
    rotateVectorQuaternion(face.rotation, {
      x: point.x,
      y: point.y,
      z: depth,
    }),
  );
}
