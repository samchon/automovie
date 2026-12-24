import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Split a body's attitude into the way it heads over the ground and its forward pitch.
 *
 * A body that lies face down or face up heads where its crown points or where it
 * points away from.
 *
 * @returns Both in degrees. A pitch above 90 degrees does not occur in a floor rest.
 */
export function levelAttitude(
  rotation: IAutoMovieQuaternion,
): { heading: number; pitch: number } {
  const forward: IAutoMovieVector3 = Q.rotateVector(rotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  const crown: IAutoMovieVector3 = Q.rotateVector(rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const steep: boolean = Math.hypot(forward.x, forward.z) <
    Math.hypot(crown.x, crown.z);
  return {
    heading: V.heading(
      !steep ? forward : forward.y > 0 ? V.scale(crown, -1) : crown,
    ),
    pitch: Math.atan2(-forward.y, crown.y) / Q.DEG2RAD,
  };
}
