import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";


/**
 * Rotate a ray point out of its quarter, keeping exact signs and signed zero.
 */
export function cartesian(
  ray: Pick<IAutoMovieViewConic.IRay, "point" | "quarter">,
): [number, number] {
  const [x, z]: readonly [number, number] = ray.point;
  return ray.quarter === 0
    ? [x, z]
    : ray.quarter === 1
      ? [-z, x]
      : ray.quarter === 2
        ? [-x, -z]
        : [z, -x];
}
