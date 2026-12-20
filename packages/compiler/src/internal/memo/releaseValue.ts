import { charge } from "./charge";
import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";

export function releaseValue(store: IStore, memo: IMemo): void {
  if (!memo.value) return;
  charge(store, memo.extras, -1);
  if (--memo.value.references === 0) {
    store.interned.delete(memo.value.digest);
    store.bytes -= memo.value.bytes;
    charge(store, memo.value.owners, -1);
  }
  memo.value = undefined;
  memo.extras = new Map();
}
