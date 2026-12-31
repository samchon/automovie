import type { IOwnerIndex } from "./IOwnerIndex";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";

/** Count only links that cross into the next walk from a proven owner. */
export function linkOwners(index: IOwnerIndex, record: IRecord, delta: 1 | -1, trial: IStore["activeTrial"]): boolean {
  for (const edge of record.edges) {
    trial?.debit("dependencies");
    if (edge.type !== "record") continue;
    const slot = index.slots.get(edge.record);
    if (!slot) return false;
    slot.incoming += delta;
  }
  for (const child of record.lent) {
    trial?.debit("dependencies");
    if (child.released) continue;
    const slot = index.slots.get(child);
    if (!slot) return false;
    slot.incoming += delta;
  }
  return true;
}
