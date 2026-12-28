import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { NO_OWNERS } from "./NO_OWNERS";
import { charge } from "./charge";
import { releaseAnswer } from "./releaseAnswer";

/**
 * Give up a record that nobody reads, and with it each record that only it read
 * and that holds no answer or has no address.
 */
export function releaseRecord(store: IStore, record: IRecord): void {
  const left: IRecord[] = [record];
  for (let next: IRecord | undefined = left.pop(); next; next = left.pop()) {
    if (next.released) continue;
    next.released = true;
    releaseAnswer(store, next);
    // The digest of an answer that was dropped earlier goes with it.
    next.digest = null;
    charge(store, next, "answer", NO_OWNERS);
    if (next.address !== null) store.records.delete(next.address);
    next.address = null;
    if (next.beside !== null) {
      const others: Set<IRecord> | undefined = store.beside.get(next.beside);
      others?.delete(next);
      if (others?.size === 0) store.beside.delete(next.beside);
      next.beside = null;
    }
    for (const edge of next.edges)
      if (
        edge.type === "record" &&
        --edge.record.readers === 0 &&
        (!edge.record.answer ||
        edge.record.address === null)
      )
        left.push(edge.record);
    next.edges = [];
    next.lent = [];
    next.scope = null;
    next.inputObjects = undefined;
    charge(store, next, "input", NO_OWNERS);
    charge(store, next, "edges", NO_OWNERS);
  }
}
