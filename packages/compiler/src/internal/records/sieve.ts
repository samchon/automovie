import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";

/**
 * The queue of answers that may be dropped. New ones enter at one end. A hand goes
 * from the oldest to the newest, passes over an answer that was asked for since it
 * last came by, and drops the first one that was not.
 *
 * @reference salsa-rs/salsa 72657530fc98d6440bfd46efec7abe6c042b6b14 (Apache-2.0 or MIT),
 *   `src/function/eviction/sieve.rs`, ported.
 */
export const sieve = {
  /** Put an answer at the newest end. */
  insert(store: IStore, record: IRecord): void {
    if (record.queued) return;
    record.queued = true;
    record.visited = false;
    record.newer = undefined;
    record.older = store.newest;
    if (store.newest) store.newest.newer = record;
    else store.oldest = record;
    store.newest = record;
    ++store.queued;
  },

  /** Take an answer out. The hand moves on if it stood there. */
  remove(store: IStore, record: IRecord): void {
    if (!record.queued) return;
    if (store.hand === record) store.hand = record.newer;
    if (record.newer) record.newer.older = record.older;
    else store.newest = record.older;
    if (record.older) record.older.newer = record.newer;
    else store.oldest = record.newer;
    record.newer = undefined;
    record.older = undefined;
    record.queued = false;
    --store.queued;
  },

  /** Take out the next answer to drop. After one full turn every mark is gone, so the second one finds it. */
  next(store: IStore): IRecord | undefined {
    let record: IRecord | undefined = store.hand ?? store.oldest;
    while (record?.visited) {
      record.visited = false;
      record = record.newer ?? store.oldest;
    }
    if (!record) return undefined;
    store.hand = record;
    sieve.remove(store, record);
    return record;
  },
};
