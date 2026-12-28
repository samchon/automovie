import type { IStore } from "./IStore";

/** The objects of an input that no kept answer has as its value. */
export function remainingNonKept(
  store: IStore,
  objects: ReadonlySet<object>,
): ReadonlySet<object> {
  const remaining: Set<object> = new Set();
  for (const item of objects) if (!store.kept.has(item)) remaining.add(item);
  return remaining;
}
