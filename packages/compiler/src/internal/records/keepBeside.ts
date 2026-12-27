import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { moveBeside } from "./moveBeside";
import { releaseRecord } from "./releaseRecord";

/**
 * Keep the further versions of a unit that a request has asked for, with those that the last request before it
 * has asked for, because an edit is often taken back. The older ones go, unless a reader still names them.
 *
 * Without an address a version would be gone after the request or with its readers, and a computation
 * that runs anew would make it again from an equal input.
 */
export function keepBeside({ store, number, aside, units }: IRequest): void {
  for (const { unit, record } of aside.values())
    if (record.address === null) moveBeside(store, unit, record);
  for (const unit of units) {
    const earlier: readonly IRecord[] = [...store.beside.get(unit) ?? []].filter(
      ({ used }) => used !== number,
    );
    const present: number = store.records.get(unit)?.used ?? number;
    const last: number = Math.max(
      present === number ? 0 : present,
      ...earlier.map(({ used }) => used),
    );
    for (const record of earlier)
      if (record.used !== last && record.readers === 0)
        releaseRecord(store, record);
  }
}
