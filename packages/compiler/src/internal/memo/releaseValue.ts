import { charge } from "./charge";
import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";
import { releaseIntern } from "./releaseIntern";
import { sieve } from "./sieve";

const EMPTY_MAP: ReadonlyMap<object, number> = new Map();

export function releaseValue(store: IStore, memo: IMemo): void {
  sieve.remove(store, memo);
  if (!memo.value) return;
  if (memo.extras.size) {
    charge(store, memo.extras, -1);
    memo.extras = EMPTY_MAP;
  }
  releaseIntern(store, memo.value);
  memo.value = undefined;
}
