import type { IAutoMovieViewConic } from "@automovie/interface";

/*
 * Preserve the exact quarter sign/swaps, including signed zero, for both
 * capabilities.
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
