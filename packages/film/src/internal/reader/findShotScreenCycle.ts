import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";

/**
 * Detect whether a `"shot"` screen layer from `rootId` targeting `startTarget`
 * forms a direct (`a -> a`) or indirect (`a -> b -> a`) self-reference cycle,
 * returning the ordered chain when cyclic or `null` when acyclic (#8801 G3).
 */
export function findShotScreenCycle(
  shots: ReadonlyMap<string, resolveShotScreenLayers.IShotDeclaration>,
  rootId: string,
  startTarget: string,
): readonly string[] | null {
  const stack: string[] = [rootId];
  const visited: Set<string> = new Set();

  function dfs(current: string): readonly string[] | null {
    if (current === rootId) return [...stack, rootId];
    if (visited.has(current)) return null;
    visited.add(current);
    stack.push(current);
    const decl: resolveShotScreenLayers.IShotDeclaration | undefined =
      shots.get(current);
    if (decl !== undefined) {
      for (const layer of decl.layers) {
        if (layer.kind !== "shot") continue;
        const hit = dfs(layer.shot);
        if (hit !== null) return hit;
      }
    }
    stack.pop();
    return null;
  }

  return dfs(startTarget);
}
