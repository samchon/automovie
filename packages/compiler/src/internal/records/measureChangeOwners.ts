import type { IRecord } from "./IRecord";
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
  if (!index || !trial) return;
  const pending = new Set<IRecord>();
  const releases: (() => void)[] = [];
  const charge = (count = 1): void => {
    if (!trial.debit("dependencies", count)) trial.checkpoint?.("accepting an edit");
  };
  const changed = (member: IMember): void => {
    charge();
    const users = index.byMember.get(member);
    if (!users) return;
    charge(users.length);
    for (const record of users) {
      if (index.pending.has(record) || pending.has(record)) continue;
      charge(record.edges.length + record.lent.length);
      releases.push(trial.reserve(8));
      pending.add(record);
    }
  };
  try {
    for (const { before, after } of edits) {
      if (!before || !after || before.node.type !== after.node.type) return;
      changed(before.node);
      for (const child of before.children) changed(child);
    }
  } finally {
    for (const release of releases) release();
  }
}
