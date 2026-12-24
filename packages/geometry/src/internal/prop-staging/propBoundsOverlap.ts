import type { IAutoMoviePropBox } from "@automovie/interface";

/** Strict intersection excludes boxes touching at a face, edge or corner. */
export function propBoundsOverlap(
  left: IAutoMoviePropBox,
  right: IAutoMoviePropBox,
): boolean {
  return left.min.x < right.max.x && left.max.x > right.min.x &&
    left.min.y < right.max.y && left.max.y > right.min.y &&
    left.min.z < right.max.z && left.max.z > right.min.z;
}
