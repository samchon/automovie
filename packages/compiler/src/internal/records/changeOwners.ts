import type { IStore } from "./IStore";
import { forgetOwners } from "./forgetOwners";
import type { IMember } from "./inputs/IMember";
import type { IRootEdit } from "./inputs/IRootEdit";
import { linkOwners } from "./linkOwners";

/** Reopen the full transitive subscriber list, even on equal-valued replacement. */
export function changeOwners(store: IStore, edits: readonly IRootEdit[], trial: IStore["activeTrial"]): void {
  const index = store.ownerIndex;
  if (!index) return;
  const changed = (member: IMember): void => {
    trial?.debit("dependencies");
    const users = index.byMember.get(member);
    if (!users) return;
    index.byMember.delete(member);
    for (const record of users) {
      trial?.debit("dependencies");
      if (index.pending.has(record)) continue;
      index.pending.add(record);
      linkOwners(index, record, -1, trial);
    }
  };
  for (const { before, after } of edits) {
    if (!before || !after || before.node.type !== after.node.type) return forgetOwners(store);
    changed(before.node);
    for (const child of before.children) changed(child);
  }
}
