import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Read the level turn of a frame's +Z, degrees about +Y from +Z. */
export function soleHeading(frame: IAutoMovieRigidTransform): number {
  return V.heading(Q.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 }));
}
