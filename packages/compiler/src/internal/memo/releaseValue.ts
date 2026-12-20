import { charge } from "./charge";
import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";
import { releaseIntern } from "./releaseIntern";

export function releaseValue(store: IStore, memo: IMemo): void {
  if (!memo.value) return;
  charge(store, memo.extras, -1);
  releaseIntern(store, memo.value);
  memo.value = undefined;
  memo.extras = new Map();
}
