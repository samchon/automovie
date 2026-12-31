import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { NO_OWNERS } from "./NO_OWNERS";
import { replaceOwners } from "./replaceOwners";

/** A failed answer stays observable even when there is no room for a starting value. */
export function releaseHint(store: IStore, record: IRecord): void {
  if (!record.hint) return;
  replaceOwners(store, record.hint.owners, NO_OWNERS);
  delete record.hint;
}
