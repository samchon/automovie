import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { besideOf } from "./besideOf";
import { releaseRecord } from "./releaseRecord";

/**
 * Keep the further versions of a unit that a request has asked for, and give up those that it
 * no longer asked for.
 *
 * An answer that read declarations is named by the edges of its readers. One that read nothing is
 * not, because it is right for every state of them. Without an address it would be gone after the
 * request, and a computation that runs anew would make it again from an equal input.
 */
export function keepBeside({ store, number, aside, units }: IRequest): void {
  for (const { unit, record } of aside.values()) {
    if (!record.query.identity || record.edges.length > 0 || !record.answer)
      continue;
    const address: string = besideOf(unit, record.version);
    if (record.address !== null || store.records.has(address)) continue;
    record.address = address;
    record.beside = unit;
    store.records.set(address, record);
    const others: Set<IRecord> | undefined = store.beside.get(unit);
    if (others) others.add(record);
    else store.beside.set(unit, new Set([record]));
  }
  for (const unit of units)
    for (const record of [...store.beside.get(unit) ?? []])
      if (
      record.used !==
      number
    )
      releaseRecord(store, record);
}
