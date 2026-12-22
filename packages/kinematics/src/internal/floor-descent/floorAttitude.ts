import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Turn a level heading about the vertical, then lean and tilt it, all in degrees. */
export function floorAttitude(
  heading: IAutoMovieQuaternion, yaw: number, pitch: number, roll: number,
): IAutoMovieQuaternion {
  const turned: IAutoMovieQuaternion = Q.multiply(heading, Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw));
  const leant: IAutoMovieQuaternion = Q.multiply(turned, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitch));
  return Q.multiply(leant, Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(roll));
}
