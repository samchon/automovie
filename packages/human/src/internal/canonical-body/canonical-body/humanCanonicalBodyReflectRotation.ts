import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A rotation conjugated by the reflection: its axis reflects and its sense reverses.
 */
export function humanCanonicalBodyReflectRotation(
  q: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return { x: -q.z, y: -q.y, z: -q.x, w: q.w };
}
