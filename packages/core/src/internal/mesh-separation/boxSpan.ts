import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

/**
 * A box's extents summed over its axes, which decides which node to split.
 */
export function boxSpan(
  node: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
): number {
  return (
    node.high[0]! -
    node.low[0]! +
    node.high[1]! -
    node.low[1]! +
    node.high[2]! -
    node.low[2]!
  );
}
