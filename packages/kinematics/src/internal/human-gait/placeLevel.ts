import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Place a level frame at an offset from a point, given in a heading's axes.
 *
 * @param point The point the offset starts from.
 * @param heading Degrees about +Y from +Z.
 * @param offset Metres, +X to the left of the heading and +Z along it.
 */
export function placeLevel(
  point: IAutoMovieVector3, heading: number, offset: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  const rotation: IAutoMovieRigidTransform["rotation"] = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    heading,
  );
  return { position: V.add(point, Q.rotateVector(rotation, offset)), rotation };
}
