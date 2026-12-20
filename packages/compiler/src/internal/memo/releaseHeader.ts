import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";

export function releaseHeader(store: IStore, memo: IMemo): void {
  store.bytes -= memo.bytes;
  if (store.memos.get(memo.id) === memo) store.memos.delete(memo.id);
  for (const edge of memo.reads)
    if (edge.type === "query") {
      const child: IMemo = store.memos.get(edge.id)!;
      if (--child.references === 0 && !child.value) releaseHeader(store, child);
    }
}
