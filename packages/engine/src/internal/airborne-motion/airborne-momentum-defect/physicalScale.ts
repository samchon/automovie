import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Scale vector components before the norm so a small share can keep a large
 * finite target representable.
 */
export function physicalScale(
  momentum: IAutoMovieVector3,
  relative: number,
  absolute: number,
): number {
  return (
    absolute +
    Math.hypot(
      relative * momentum.x,
      relative * momentum.y,
      relative * momentum.z,
    )
  );
}
