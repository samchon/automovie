import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The heading facing a horizontal direction: a turn about +Y taking +Z onto
 * it; identity for a vertical or zero direction.
 */
export function heading(
  direction: IAutoMovieVector3,
  about: (angleDeg: number) => IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  if (direction.x === 0 && direction.z === 0) return { x: 0, y: 0, z: 0, w: 1 };
  return about((Math.atan2(direction.x, direction.z) * 180) / Math.PI);
}
