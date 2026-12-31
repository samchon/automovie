import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { besideOf } from "./besideOf";
import { chargeRecord } from "./chargeRecord";
import { forgetOwners } from "./forgetOwners";

/**
 * Hold a record as a further version of its unit, so that the address of the unit is free for another one.
 *
 * One that read declarations is tested when it is found again. It was made in one view of them, so it is held
 * for the unit of that view alone.
 *
 * @param unit The address of the unit.
 * @returns Whether it is held now.
 */
export function moveBeside(
  store: IStore,
  unit: string,
  record: IRecord,
): boolean {
  if (!record.query.identity || !record.answer) return false;
  if (
    record.edges.length > 0 &&
    record.address !== null &&
    record.address !== unit
  )
    return false;
  const address: string = besideOf(unit, record.version);
  if (store.records.has(address)) return false;
  forgetOwners(store);
  if (record.address !== null) store.records.delete(record.address);
  record.address = address;
  record.beside = unit;
  chargeRecord(store, record);
  store.records.set(address, record);
  const others: Set<IRecord> | undefined = store.beside.get(unit);
  if (others) others.add(record);
  else store.beside.set(unit, new Set([record]));
  return true;
}
