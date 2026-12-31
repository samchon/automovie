import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { NO_OWNERS } from "./NO_OWNERS";
import { charge } from "./charge";
import { chargeEdges } from "./chargeEdges";
import { chargeRecord } from "./chargeRecord";
import { forgetOwners } from "./forgetOwners";

/** Frozen empty key placeholder so released records never retain input payloads. */
const RELEASED_KEY: IRecord["key"] = Object.freeze({ input: undefined });

/**
 * Give up a record that nobody reads, and with it each record that only it read
 * and that holds no answer or has no address. Clears its retained key and prunes
 * incoming `lent` links from any surviving parents so released keys cannot leak.
 */
export function releaseRecord(store: IStore, record: IRecord): void {
  forgetOwners(store);
  const trial = store.activeTrial;
  const left: IRecord[] = [record];
  for (let next: IRecord | undefined = left.pop(); next; next = left.pop()) {
    trial?.debit("dependencies");
    if (next.released) continue;
    next.released = true;
    chargeRecord(store, next);
    // No reader can verify a released record again. During a full
    // collection some unreachable readers may still be in the worklist.
    // Encoding the disappearing answer for those readers would be wasted.
    next.answer = null;
    next.spine = null;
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
    trial?.debit("dependencies", next.edges.length + next.lent.length + (next.lenders?.size ?? 0));
    for (const edge of next.edges)
      if (
        edge.type === "record" &&
        --edge.record.readers === 0 &&
        (!edge.record.answer ||
        edge.record.address === null)
      )
        left.push(edge.record);
    next.edges = [];
    for (let i: number = 0; i < next.lent.length; ++i) {
      const child: IRecord = next.lent[i]!;
      child.lenders?.delete(next);
      if (child.lenders?.size === 0) child.lenders = undefined;
    }
    next.lent = [];
    if (next.lenders !== undefined) {
      for (const [parent, slot] of next.lenders) {
        if (parent.released) continue;
        const idx: number =
          parent.lent[slot] === next ? slot : parent.lent.indexOf(next);
        if (idx !== slot) trial?.debit("dependencies", idx === -1 ? parent.lent.length : idx + 1);
        if (idx === -1) continue;
        // An unobserved loan cannot later be mistaken for an empty read set.
        if (parent.loanTrace === undefined) parent.loanTrace = null;
        const last: IRecord = parent.lent.pop()!;
        if (idx < parent.lent.length) {
          parent.lent[idx] = last;
          last.lenders?.set(parent, idx);
        }
        chargeEdges(store, parent);
      }
      next.lenders = undefined;
    }
    next.key = RELEASED_KEY;
    next.scope = null;
    next.inputObjects = undefined;
    charge(store, next, "input", NO_OWNERS);
    charge(store, next, "edges", NO_OWNERS);
  }
}
