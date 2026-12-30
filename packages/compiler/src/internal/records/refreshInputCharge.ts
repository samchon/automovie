import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { chargeRecord } from "./chargeRecord";
import { hasNewlyKept } from "./hasNewlyKept";
import { measureValue } from "./measureValue";
import { remainingNonKept } from "./remainingNonKept";

/**
 * Refresh a record's retained input byte charge if any previously non-kept object
 * in `record.inputObjects` has since been marked `kept` in `store.kept`.
 *
 * Returns in O(1) with zero allocation when `record.inputObjects` is absent or empty, and as
 * long as the store has kept nothing new since the last look.
 */
export function refreshInputCharge(store: IStore, record: IRecord): void {
  const objects: ReadonlySet<object> | undefined = record.inputObjects;
  if (objects === undefined || objects.size === 0) return;
  const scanned = record.inputScanned;
  if (scanned === store.keptIds) return;
  record.inputScanned = store.keptIds;
  if (!hasNewlyKept(store, objects, scanned, record.answer?.value)) return;
  const { bytes, owners } = measureValue(store, record.key.input);
  record.inputObjects = remainingNonKept(store, objects);
  chargeRecord(store, record);
  owners.set(record.key, bytes);
  charge(store, record, "input", owners);
}
