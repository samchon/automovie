import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/**
 * Turn a palm or a sole the shortest way until it faces the floor.
 *
 * @param rotation The world attitude of the hand or the foot.
 * @param face The attitude of the site in it, +Y out of the body.
 */
export function layFlat(rotation: IAutoMovieQuaternion, face: IAutoMovieQuaternion): IAutoMovieQuaternion {
  const out: IAutoMovieVector3 = Q.rotateVector(rotation, Q.rotateVector(face, { x: 0, y: 1, z: 0 }));
  const across: IAutoMovieVector3 = V.cross(out, DOWN);
  const sine: number = V.length(across);
  // A face that looks straight up turns about the part's own side.
  const axis: IAutoMovieVector3 = sine > 0 ? V.scale(across, 1 / sine) : Q.rotateVector(rotation, { x: 1, y: 0, z: 0 });
  const angle: number = Math.atan2(sine, V.dot(out, DOWN)) / Q.DEG2RAD;
  return Q.normalize(Q.multiply(Q.prepareAxisAngle(axis)(angle), rotation));
}
