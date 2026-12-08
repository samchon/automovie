import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Return the four-component dot product. For unit quaternions it is the
 * cosine of half the rotation between them, negative when they lie on
 * opposite hemispheres.
 *
 * @param a The first quaternion.
 * @param b The second quaternion.
 * @returns The sum of the component products.
 */
export function dot(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
}
