import type { IStore } from "./IStore";

/** Whether an object of an input that was not kept has become the value of a kept answer. */
export function hasNewlyKept(
  store: IStore,
  objects: ReadonlySet<object>,
): boolean {
  for (const item of objects) if (store.kept.has(item)) return true;
  return false;
}
