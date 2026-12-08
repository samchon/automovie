import type { IWallOpeningBounds } from "./IWallOpeningBounds";

/* Edge contact is allowed. Corner pinches are checked on the wall lattice. */
export function buildWallOverlaps(
  left: IWallOpeningBounds,
  right: IWallOpeningBounds,
): boolean {
  return (
    left.x < right.maxX &&
    left.maxX > right.x &&
    left.y < right.maxY &&
    left.maxY > right.y
  );
}
