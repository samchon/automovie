import type { IAutoMoviePropBox } from "@automovie/interface";

/** The largest directed gap between two boxes in the passage frame. */
export function sockFaceBoundsGap(
  a: IAutoMoviePropBox,
  b: IAutoMoviePropBox,
): number {
  return Math.max(
    a.min.x - b.max.x,
    b.min.x - a.max.x,
    a.min.y - b.max.y,
    b.min.y - a.max.y,
    a.min.z - b.max.z,
    b.min.z - a.max.z,
  );
}
