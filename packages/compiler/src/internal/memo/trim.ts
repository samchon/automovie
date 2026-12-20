import type { IAutoMovieCompilerExecution } from "../../session";
import type { IMemo } from "./IMemo";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { releaseHeader } from "./releaseHeader";
import { releaseValue } from "./releaseValue";

// Salsa 72657530fc98 src/function/eviction/lru.rs:14–58 records access
// revisions. Break ties as MuJoCo da8449a12f4c src/user/user_cache.h:105–110.
export function trim(request: IRequest): void {
  const store: IStore = request.store;
  const events: IAutoMovieCompilerExecution[] = [];
  function evict(memo: IMemo): void {
    releaseValue(store, memo);
    if (memo.references === 0) releaseHeader(store, memo);
    if (store.observe) events.push({
      type: "evict", name: memo.name, entry: memo.entry, revision: memo.verified,
      occurrence: memo.key.occurrence && structuredClone(memo.key.occurrence),
    });
  }
  for (const id of request.transient) {
    const memo: IMemo | undefined = store.memos.get(id);
    if (memo?.value && memo.untracked) evict(memo);
  }
  if (store.bytes > store.capacity) {
    const candidates: IMemo[] = [...store.memos.values()].filter((memo: IMemo): boolean => !!memo.value);
    candidates.sort((a: IMemo, b: IMemo): number =>
      a.access - b.access || a.count - b.count || a.inserted - b.inserted);
    for (const memo of candidates) {
      if (store.bytes <= store.capacity) break;
      evict(memo);
    }
  }
  // Finish reclamation even if an observer cancels the request.
  for (const event of events) store.observe?.(event);
}
