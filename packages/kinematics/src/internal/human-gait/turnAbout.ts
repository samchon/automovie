import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Turn a frame about its own +Y at a point of it.
 *
 * @param point The point of the frame that lies at `socket` after the turn.
 */
export function turnAbout(
  frame: IAutoMovieRigidTransform, point: IAutoMovieVector3, degrees: number, socket: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees);
  return Rigid.prepareCompose(frame)({ position: V.subtract(point, Q.rotateVector(rotation, socket)), rotation });
}
