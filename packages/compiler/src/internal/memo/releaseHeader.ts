import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { releaseIntern } from "./releaseIntern";

export function releaseHeader(store: IStore, memo: IMemo): void {
  store.bytes -= memo.bytes;
  if (memo.owners.size) charge(store, memo.owners, -1);
  if (memo.argument) releaseIntern(store, memo.argument);
  if (memo.arguments) for (const argument of memo.arguments) releaseIntern(store, argument);
  if (store.memos.get(memo.id) === memo) store.memos.delete(memo.id);
  for (const edge of memo.reads)
    if (edge.type === "query") {
      const child: IMemo = store.memos.get(edge.id)!;
      if (--child.references === 0 && !child.value) releaseHeader(store, child);
    }
}
