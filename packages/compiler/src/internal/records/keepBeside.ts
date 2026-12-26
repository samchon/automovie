import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { moveBeside } from "./moveBeside";
import { releaseRecord } from "./releaseRecord";

/**
 * Keep the further versions of a unit that a request has asked for, with those that the last request before it
 * has asked for, because an edit is often taken back. The older ones go.
 *
 * An answer that read declarations is named by the edges of its readers. One that read nothing is
 * not, because it is right for every state of them. Without an address it would be gone after the
 * request, and a computation that runs anew would make it again from an equal input.
 */
export function keepBeside({ store, number, aside, units }: IRequest): void {
  for (const { unit, record } of aside.values())
    if (record.address === null) moveBeside(store, unit, record);
  for (const unit of units) {
    const earlier: readonly IRecord[] = [...store.beside.get(unit) ?? []].filter(({ used }) => used !== number);
    const present: number = store.records.get(unit)?.used ?? number;
    const last: number = Math.max(present === number ? 0 : present, ...earlier.map(({ used }) => used));
    for (const record of earlier) if (record.used !== last) releaseRecord(store, record);
  }
}
