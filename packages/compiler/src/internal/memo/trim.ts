import type { IAutoMovieCompilerExecution } from "../../session";
import type { IMemo } from "./IMemo";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { releaseHeader } from "./releaseHeader";
import { releaseValue } from "./releaseValue";
import { sieve } from "./sieve";

function ownBytes(memo: IMemo): number {
  let own: number = memo.bytes + (memo.value?.bytes ?? 0);
  const valueOwners = memo.value?.owners;
  if (!memo.owners.size && !valueOwners?.size && !memo.extras.size) return own;
  const seen: Set<object> = new Set();
  for (const [owner, size] of memo.owners) {
    seen.add(owner);
    own += size;
  }
  if (valueOwners) {
    for (const [owner, size] of valueOwners) {
      if (!seen.has(owner)) {
        seen.add(owner);
        own += size;
      }
    }
  }
  for (const [owner, size] of memo.extras) {
    if (!seen.has(owner)) {
      seen.add(owner);
      own += size;
    }
  }
  return own;
}

// Salsa 72657530fc98 src/function/eviction/sieve.rs:1-400 (Apache-2.0/MIT):
// O(1) amortized scan-resistant SIEVE eviction. Evict transient and oversized
// entries first, sweep existing residents to make room for newly admitted memos,
// then admit the request's surviving memos at the newest end.
export function trim(request: IRequest): void {
  const store: IStore = request.store;
  const events: IAutoMovieCompilerExecution[] | undefined = store.observe ? [] : undefined;
  function evict(memo: IMemo): void {
    releaseValue(store, memo);
    if (memo.references === 0) releaseHeader(store, memo);
    if (events) events.push({
      type: "evict", name: memo.name, entry: memo.entry, revision: memo.verified,
      occurrence: memo.key.occurrence && structuredClone(memo.key.occurrence),
    });
  }
  for (const id of request.transient) {
    const memo: IMemo | undefined = store.memos.get(id);
    if (memo?.value && memo.untracked) evict(memo);
  }
  // Evict entries that cannot fit alone before displacing reusable working-set entries.
  if (store.bytes > store.capacity) {
    for (const memo of request.admitted) {
      if (memo.value && store.memos.get(memo.id) === memo && ownBytes(memo) > store.capacity)
        evict(memo);
    }
    if (store.bytes > store.capacity) {
      const oversized: IMemo[] = [];
      for (const memo of store.memos.values()) {
        if (memo.value && ownBytes(memo) > store.capacity) oversized.push(memo);
      }
      for (const memo of oversized) evict(memo);
    }
    // Sweep existing SIEVE residents before admitting newly created memos (deferred admission).
    while (store.bytes > store.capacity) {
      const victim: IMemo | undefined = sieve.selectVictim(store);
      if (!victim) break;
      evict(victim);
    }
  }
  // Admit surviving memos created in this request at the newest end (`visited = false`).
  for (const memo of request.admitted) {
    if (memo.value && store.memos.get(memo.id) === memo && !memo.inSieve)
      sieve.insert(store, memo);
  }
  // If this single request admitted more bytes than capacity, sweep again.
  while (store.bytes > store.capacity) {
    const victim: IMemo | undefined = sieve.selectVictim(store);
    if (!victim) break;
    evict(victim);
  }
  // Finish reclamation even if an observer cancels the request.
  if (events) for (const event of events) store.observe?.(event);
}
