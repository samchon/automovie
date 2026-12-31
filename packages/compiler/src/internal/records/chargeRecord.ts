import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { sampleWorking } from "./sampleWorking";

/**
 * An identity can be much longer than the projected input it names.
 * Charge the two retained strings and the reference slots used to track
 * later overlap. A beside entry also holds the unit address and a set slot.
 */
export function chargeRecord(store: IStore, record: IRecord): void {
  const bytes: number = record.released ? 0 :
    2 * (record.version.length + (record.address?.length ?? 0)) +
    8 * (record.inputObjects?.size ?? 0) +
    (record.beside === null ? 0 : 16 + 2 * record.beside.length);
  store.bytes += bytes - (record.metadataBytes ?? 0);
  record.metadataBytes = bytes;
  store.peak = Math.max(store.peak, store.bytes);
  if (store.activeTrial) sampleWorking(store);
}
