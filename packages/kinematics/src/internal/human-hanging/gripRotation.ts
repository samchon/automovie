import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieQuaternion,
} from "@automovie/interface";

// The socket faces into the support. A half turn about the target's local
// +Z reverses its outward +Y normal and preserves the authored forward axis.
export function gripRotation(target: Frame): IAutoMovieQuaternion {
  return Q.multiply(target.rotation, { x: 0, y: 0, z: 1, w: 0 });
}
