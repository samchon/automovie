import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { NO_OWNERS } from "./NO_OWNERS";
import { charge } from "./charge";
import { measureEdges } from "./measureEdges";

/** Keep sealed invariant reads charged even after their last live link is gone. */
export function chargeEdges(store: IStore, record: IRecord): void {
  if (!record.edges.length && !record.scope && !record.lent.length &&
      !record.loanTrace && !record.restoredDependency && !record.depCache) {
    charge(store, record, "edges", NO_OWNERS);
    return;
  }
  const owners: Map<object, number> = new Map();
  const bytes: number = measureEdges(record.edges, record.scope, record.lent.length, owners)
    + 2 * (record.loanTrace?.length ?? 0)
    + 2 * (record.restoredDependency?.length ?? 0)
    + (record.depCache ? 5 * 8 + 2 * (record.depCache.digest?.length ?? 0) : 0);
  owners.set(record, bytes);
  charge(store, record, "edges", owners);
}
