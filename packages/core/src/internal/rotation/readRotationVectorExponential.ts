import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Exponentiate a rotation vector with its magnitude already known, in radians. */
export function readRotationVectorExponential(
  vector: IAutoMovieVector3,
  angle: number,
): IAutoMovieQuaternion {
  const half: number = angle / 2;
  const scale: number = angle > 1e-12 ? Math.sin(half) / angle : 0.5;
  return {
    x: vector.x * scale,
    y: vector.y * scale,
    z: vector.z * scale,
    w: Math.cos(half),
  };
}
