import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";

/**
 * Intrusive doubly-linked queue operations for SIEVE eviction.
 *
 * Salsa 72657530fc98 `src/function/eviction/sieve.rs:1-400` (Apache-2.0/MIT):
 * new residents enter at the newest end (`sieveHead`) with `visited = false`;
 * the eviction hand scans from `sieveTail` (oldest) toward `sieveHead` (newest).
 */
export namespace sieve {
  /** Insert a resident memo at the newest end (`sieveHead`). */
  export function insert(store: IStore, memo: IMemo): void {
    if (memo.inSieve) return;
    memo.inSieve = true;
    memo.visited = false;
    memo.sievePrev = undefined;
    memo.sieveNext = store.sieveHead;
    if (store.sieveHead) store.sieveHead.sievePrev = memo;
    else store.sieveTail = memo;
    store.sieveHead = memo;
    ++store.sieveCount;
  }

  /** Remove a memo from the SIEVE queue in O(1), advancing `sieveHand` if needed. */
  export function remove(store: IStore, memo: IMemo): void {
    if (!memo.inSieve) return;
    if (store.sieveHand === memo) store.sieveHand = memo.sievePrev;
    const prev: IMemo | undefined = memo.sievePrev;
    const next: IMemo | undefined = memo.sieveNext;
    if (prev) prev.sieveNext = next;
    else store.sieveHead = next;
    if (next) next.sievePrev = prev;
    else store.sieveTail = prev;
    memo.sievePrev = undefined;
    memo.sieveNext = undefined;
    memo.inSieve = false;
    --store.sieveCount;
  }

  /** Select and unlink one eviction victim in O(1) amortized (<= 2 * sieveCount steps). */
  export function selectVictim(store: IStore): IMemo | undefined {
    if (store.sieveCount === 0) return undefined;
    const limit: number = 2 * store.sieveCount;
    let cursor: IMemo | undefined = store.sieveHand ?? store.sieveTail;
    for (let step: number = 0; step < limit && cursor; ++step) {
      if (cursor.visited) {
        cursor.visited = false;
        cursor = cursor.sievePrev ?? store.sieveTail;
      } else {
        const nextHand: IMemo | undefined = cursor.sievePrev;
        remove(store, cursor);
        store.sieveHand = nextHand;
        return cursor;
      }
    }
    if (!cursor) return undefined;
    const nextHand: IMemo | undefined = cursor.sievePrev;
    remove(store, cursor);
    store.sieveHand = nextHand;
    return cursor;
  }
}
