import type { IForest } from "./inputs/IForest";

/** Retire unused overlays and account for each surviving replacement once. */
export function dropOverlays(forest: IForest, request: number): ReadonlyMap<object, number> {
  const owners = new Map<object, number>();
  const pending: IForest[] = [forest];
  while (pending.length) {
    const { overlays } = pending.pop()!;
    for (const [key, over] of overlays)
      if (over.used !== request) overlays.delete(key);
      else {
        // The name and the forest reference live beside the owned root.
        owners.set(over, 16 + 2 * key.length);
        if (over.overlayRoot) owners.set(over.overlayRoot, over.overlayRoot.bytes);
        if (over.overlays.size) pending.push(over);
      }
  }
  return owners;
}
