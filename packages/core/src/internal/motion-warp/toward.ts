import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The heading from one point toward another, degrees; the fallback heading
 * when they share a vertical.
 */
export function toward(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  fallback: number,
): number {
  const x: number = to.x - from.x;
  const z: number = to.z - from.z;
  return x === 0 && z === 0 ? fallback : (Math.atan2(x, z) * 180) / Math.PI;
}
