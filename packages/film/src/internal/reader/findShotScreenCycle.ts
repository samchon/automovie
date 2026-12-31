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
  interface IVisit {
    readonly id: string;
    next: number;
  }
  const root = shots.get(rootId)?.entryId;
  const visited = new Set<string>();
  const stack: IVisit[] = [{ id: startTarget, next: 0 }];
  while (stack.length) {
    const current: IVisit = stack[stack.length - 1]!;
    const shot = shots.get(current.id);
    if (current.id === rootId || (root !== undefined && shot?.entryId === root))
      return [rootId, ...stack.map(({ id }) => id)];
    const key = shot?.entryId === undefined ? "shot:" + current.id : "entry:" + shot.entryId;
    if (!shot || (current.next === 0 && visited.has(key))) {
      stack.pop();
      continue;
    }
    if (current.next === 0) visited.add(key);
    const layer = shot.layers[current.next++];
    if (!layer) stack.pop();
    else if (layer.kind === "shot") stack.push({ id: layer.shot, next: 0 });
  }
  return null;
}
