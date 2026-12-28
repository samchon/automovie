import type { IPlace } from "./IPlace";
import type { IRequest } from "./IRequest";
import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";
import { overlayForest } from "./inputs/overlayForest";

/**
 * Lay inline declarations over the declarations of a place, one after the other.
 * Equal ones over the same forest give the same forest, so what was tested in it
 * once is not tested again in the request. One that already lies there with equal
 * content changes nothing.
 */
export function layOver(
  request: IRequest,
  place: IPlace,
  roots: readonly IRoot[],
): IPlace {
  if (!roots.length) return place;
  let { forest, view }: IPlace = place;
  for (const root of roots) {
    view += `|${root.key}`;
    const existing: IRoot | undefined = forest.roots.get(root.key);
    if (existing === root || existing?.content === root.content) continue;
    let next: IForest | undefined = forest.overlays.get(root.content);
    if (!next) {
      next = overlayForest(forest, root, ++request.store.stamps);
      forest.overlays.set(root.content, next);
    }
    next.used = request.number;
    (forest.latest ??= new Map()).set(root.key, next);
    forest = next;
  }
  return {
    entry: place.entry,
    view,
    base: place.base,
    forest,
    chain: [...place.chain, ...roots],
    owner: place.owner,
    entryOwner: place.entryOwner,
  };
}
