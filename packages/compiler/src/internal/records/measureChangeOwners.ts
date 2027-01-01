import type { IStore } from "./IStore";
import type { IMember } from "./inputs/IMember";
import type { IRootEdit } from "./inputs/IRootEdit";

/** Charge the dependency work of an owner update before an edit is committed. */
export function measureChangeOwners(
  store: IStore,
  edits: readonly IRootEdit[],
  trial: IStore["activeTrial"],
): void {
  const index = store.ownerIndex;
  if (!index) return;
  const pending = new Set(index.pending);
  const changed = (member: IMember): void => {
    trial?.debit("dependencies");
    const users = index.byMember.get(member);
    if (!users) return;
    trial?.debit("dependencies", users.length);
    for (const record of users) {
      if (pending.has(record)) continue;
      pending.add(record);
      trial?.debit("dependencies", record.edges.length + record.lent.length);
    }
  };
  for (const { before, after } of edits) {
    if (!before || !after || before.node.type !== after.node.type) return;
    changed(before.node);
    for (const child of before.children) changed(child);
  }
}
