import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

/**
 * Squared distance between two boxes, a lower bound for anything inside them.
 */
export function boxDistance2(
  a: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
  b: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
): number {
  let total: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const apart: number = Math.max(
      0,
      a.low[axis]! - b.high[axis]!,
      b.low[axis]! - a.high[axis]!,
    );
    total += apart * apart;
  }
  return total;
}
