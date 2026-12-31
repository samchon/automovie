import type { IRecord } from "./IRecord";
import type { IMember } from "./inputs/IMember";

/** A partition of the last complete retirement walk, valid only for that graph. */
export interface IOwnerIndex {
  /** Records without a proof for the current declarations, including recent undo versions. */
  readonly pending: Set<IRecord>;
  /** Replacing any member of a transitive read scope retires its proof. */
  readonly byMember: WeakMap<IMember, IRecord[]>;
  /** Preserve eviction order and count edges from records outside the pending set. */
  readonly slots: Map<IRecord, { readonly order: number; incoming: number }>;
}
