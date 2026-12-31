import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReadCache } from "./ILoftSolidReadCache";

/**
 * Reserve a range for each repeated solid of a fixed tree. Only occurrences
 * visited at the current point enter the range, in traversal order. Frame
 * comparisons have a tolerance and cannot partition the places in advance.
 */
export function prepareLoftReadCache(tree: ILoftComposition): ILoftSolidReadCache {
  const sizes: Map<ILoftSolid, number> = new Map();
  const visit = (node: ILoftComposition): void => {
    if (node.type === "part") sizes.set(node.solid, (sizes.get(node.solid) ?? 0) + 1);
    else node.children.forEach(visit);
  };
  visit(tree);
  const groups: Map<ILoftSolid, { start: number; count: number }> = new Map();
  let start: number = 0;
  for (const [solid, size] of sizes) {
    if (size === 1) continue;
    groups.set(solid, { start, count: 0 });
    start += size;
  }
  return {
    groups, count: 0, solids: [], frames: [], limits: [], readings: [],
    turns: [], nearests: [], clears: [],
  };
}
