import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";
import { charge } from "./charge";

export function releaseHeader(store: IStore, memo: IMemo): void {
  store.bytes -= memo.bytes;
  charge(store, memo.owners, -1);
  if (store.memos.get(memo.id) === memo) store.memos.delete(memo.id);
  for (const edge of memo.reads)
    if (edge.type === "query") {
      const child: IMemo = store.memos.get(edge.id)!;
      if (--child.references === 0 && !child.value) releaseHeader(store, child);
    }
}
