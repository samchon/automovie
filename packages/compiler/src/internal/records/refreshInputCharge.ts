import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { measureValue } from "./measureValue";

/**
 * Refresh a record's retained input byte charge if any previously non-kept object
 * in `record.inputObjects` has since been marked `kept` in `store.kept`.
 *
 * Returns in O(1) with zero allocation when `record.inputObjects` is absent or empty.
 */
export function refreshInputCharge(store: IStore, record: IRecord): void {
  const objects: ReadonlySet<object> | undefined = record.inputObjects;
  if (objects === undefined || objects.size === 0) return;
  let overlapped: boolean = false;
  for (const item of objects) {
    if (store.kept.has(item)) {
      overlapped = true;
      break;
    }
  }
  if (!overlapped) return;
  const measured = measureValue(store, record.key.input);
  const remaining: Set<object> = new Set();
  for (const item of objects)
    if (!store.kept.has(item)) remaining.add(item);
  record.inputObjects = remaining;
  charge(
    store,
    record,
    "input",
    new Map([...measured.owners, [record.key, measured.bytes]]),
  );
}
