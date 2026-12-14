import type { IAutoMovieVector3 } from "@automovie/interface";

/** A unit vector, or the stated fallback when the input has no length. */
export function unitOr(
  value: IAutoMovieVector3,
  fallback: IAutoMovieVector3,
): IAutoMovieVector3 {
  const length: number = Math.sqrt(
    value.x * value.x + value.y * value.y + value.z * value.z,
  );
  if (length === 0) return fallback;
  return { x: value.x / length, y: value.y / length, z: value.z / length };
}
