import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { NO_OWNERS } from "./NO_OWNERS";
import { charge } from "./charge";
import { measureEdges } from "./measureEdges";

/** Keep sealed invariant reads charged even after their last live link is gone. */
export function chargeEdges(store: IStore, record: IRecord): void {
  const bytes = measureEdges(record.edges, record.scope, record.lent.length)
    + 2 * (record.loanTrace?.length ?? 0);
  charge(store, record, "edges", bytes ? new Map([[record, bytes]]) : NO_OWNERS);
}
