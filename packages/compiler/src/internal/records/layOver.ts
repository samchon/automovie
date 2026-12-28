import type { IPlace } from "./IPlace";
import type { IRequest } from "./IRequest";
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
    if (
      !forest.admissions.has(root.key) &&
      (existing === root || (existing && existing.content === root.content))
    )
      continue;
    const versions = forest.overlays;
    let next = versions.get(root.key);
    if (next) {
      const prior = next.roots.get(root.key)!;
      if (prior !== root && prior.content !== root.content) {
        // Root keys begin with a length. Only competing versions need digest keys.
        versions.set("#" + prior.content, next);
        const key = "#" + root.content;
        next = versions.get(key);
        if (next) {
          versions.delete(key);
          versions.set(root.key, next);
        }
      }
    }
    if (!next) {
      next = overlayForest(forest, root, ++request.store.stamps);
      versions.set(root.key, next);
    }
    next.used = request.number;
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
