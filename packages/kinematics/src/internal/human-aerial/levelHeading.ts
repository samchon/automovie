import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieQuaternion as Rotation } from "@automovie/interface";

/**
 * The upright attitude that faces the way a body faces.
 *
 * A body that lies faces the way in which its head would come up.
 */
export function levelHeading(rotation: Rotation): Rotation {
  if (rotation.x === 0 && rotation.z === 0) return rotation;
  const ahead = Q.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  const facing = Math.hypot(ahead.x, ahead.z) > Number.EPSILON ? ahead
    : V.scale(Q.rotateVector(rotation, { x: 0, y: 1, z: 0 }), -Math.sign(ahead.y));
  return Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(V.heading(facing));
}
