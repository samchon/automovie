import type { IPlace } from "./IPlace";
import type { IRequest } from "./IRequest";
import { equalValues } from "./equalValues";
import type { IRoot } from "./inputs/IRoot";
import { overlayForest } from "./inputs/overlayForest";

/**
 * Lay inline declarations over the declarations of a place, one after the other.
 * Equal ones over the same forest give the same forest, so what was tested in it
 * once is not tested again in the request. One that already lies there with equal
 * content and admission findings changes nothing.
 */
export function layOver(
  request: IRequest,
  place: IPlace,
  roots: readonly IRoot[],
): IPlace {
  if (!roots.length) return place;
  let { forest, view }: IPlace = place;
  for (const root of roots) {
    // A name can contain a separator or an entire following root key.
    view += `|${root.key.length}:${root.key}`;
    const existing: IRoot | undefined = forest.roots.get(root.key);
    const hasTold: boolean = root.told !== undefined && root.told.length > 0;
    const sameAdmission: boolean = hasTold
      ? equalValues(forest.admissions.get(root.key), root.told, false, request.store.activeTrial?.debit.bind(request.store.activeTrial))
      : !forest.admissions.has(root.key);
    if (
      sameAdmission &&
      (existing === root || (existing && existing.content === root.content))
    )
      continue;
    const versions = forest.overlays;
    let next = hasTold ? undefined : versions.get(root.key);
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
      next = overlayForest(forest, root, ++request.store.stamps, request.store.activeTrial);
      if (!hasTold) versions.set(root.key, next);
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
