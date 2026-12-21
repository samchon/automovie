import { charge } from "./charge";
import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";
import { releaseIntern } from "./releaseIntern";
import { sieve } from "./sieve";

export function releaseValue(store: IStore, memo: IMemo): void {
  sieve.remove(store, memo);
  if (!memo.value) return;
  charge(store, memo.extras, -1);
  releaseIntern(store, memo.value);
  memo.value = undefined;
  memo.extras = new Map();
}
