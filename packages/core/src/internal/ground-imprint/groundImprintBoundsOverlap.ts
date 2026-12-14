import type { IGroundImprintBounds } from "./IGroundImprintBounds";

/** Whether two boxes share interior area; touching edges do not overlap. */
export function groundImprintBoundsOverlap(
  a: IGroundImprintBounds,
  b: IGroundImprintBounds,
): boolean {
  return (
    a.left < b.right && b.left < a.right && a.near < b.far && b.near < a.far
  );
}
