import type { IForest } from "./inputs/IForest";

/** Forget the forests over this one that the last request did not use. */
export function dropOverlays(forest: IForest, request: number): void {
  if (forest.latest)
    for (const [key, over] of forest.latest)
      if (over.used !== request) forest.latest.delete(key);
  for (const [content, over] of forest.overlays)
    if (over.used === request) dropOverlays(over, request);
    else forest.overlays.delete(content);
}
