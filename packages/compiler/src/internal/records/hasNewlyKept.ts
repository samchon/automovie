import type { IStore } from "./IStore";

/** Whether an object of an input that was not kept has become the value of a kept answer. */
export function hasNewlyKept(
  store: IStore,
  objects: ReadonlySet<object>,
  scanned: number | undefined,
  value: unknown,
): boolean {
  // Each new kept root gets a distinct, increasing id. If the only addition
  // was this answer, test the root against the input instead of scanning it.
  // A child may have kept an input even if this answer is unchanged.
  if (objects.size > 2 && scanned === store.keptIds - 1 &&
      value !== null && typeof value === "object" &&
      store.kept.get(value)?.id === store.keptIds)
    return objects.has(value);
  // An older edition can span several additions. Intersect the two live
  // sets from the smaller side, including roots kept by other queries.
  if (store.kept.size < objects.size) {
    for (const item of store.kept.keys()) if (objects.has(item)) return true;
    return false;
  }
  for (const item of objects) if (store.kept.has(item)) return true;
  return false;
}
