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
  const trial = store.activeTrial;
  trial?.debit("dependencies", aside.size + units.size);
  for (const { unit, record } of aside.values())
    if (!record.released && record.address === null) moveBeside(store, unit, record);
  // A new identity has no previous versions to rank or release.
  for (const unit of units) {
    const versions = store.beside.get(unit);
    if (!versions?.size) continue;
    const present = store.records.get(unit)?.used ?? number;
    let last = present === number ? 0 : present;
    trial?.debit("dependencies", versions.size);
    for (const { used } of versions)
      if (used !== number && used > last) last = used;
    // Release can only delete from this set. A cascade that deletes a later
    // version has already released it, so the iterator can skip that version.
    for (const record of versions) {
      trial?.debit("dependencies");
      if (record.used !== number && record.used !== last && record.readers === 0)
        releaseRecord(store, record);
    }
  }
}
