import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import { resolveLoftBlendDetail } from "../loft-solid/resolveLoftBlendDetail";
import { lowerBoundLoftUnionTree } from "./lowerBoundLoftUnionTree";

/**
 * Each union measures the gap between its child readings. A rounded child
 * can be closer than any of its leaves. Check from the inside out, so the
 * gap-free lower bound of a child is used only after checking its own gaps.
 */
export function certifyLoftChildGaps(
  node: ILoftComposition,
  bounds: ReadonlyMap<ILoftComposition.IPart, number>,
  required?: readonly ILoftComposition.IPart[],
): boolean {
  if (required?.some((target) => !bounds.has(target))) return false;
  return inspect(node) !== null;

  function inspect(part: ILoftComposition): { cell: number; requiredCell: number } | null {
    if (part.type === "part") return {
      cell: bounds.has(part) ? part.solid.detail : 0,
      requiredCell: required?.includes(part) ? part.solid.detail : Infinity,
    };
    const earlier: { cell: number; lower: number }[] = [];
    let largest = 0;
    let requiredCell = Infinity;
    for (const child of part.children) {
      const result = inspect(child);
      if (result === null) return null;
      const { cell } = result;
      requiredCell = Math.min(requiredCell, result.requiredCell);
      if (cell === 0) continue;
      if (part.type === "difference") return null;
      const lower = lowerBoundLoftUnionTree(child, (leaf) => bounds.get(leaf) ?? Infinity);
      for (const other of earlier) {
        const detail = resolveLoftBlendDetail(part.detail, Math.min(cell, other.cell));
        if (
          Math.min(lower, other.lower) === -Infinity ||
          lower + other.lower < 2 * LOFT_ROOM * detail
        )
          return null;
      }
      earlier.push({ cell, lower });
      largest = Math.max(largest, cell);
    }
    // A co-winning leaf must survive in every containing child. The
    // gap reader takes the finest detail among all surviving parts.
    return { cell: Math.min(largest, requiredCell), requiredCell };
  }
}
