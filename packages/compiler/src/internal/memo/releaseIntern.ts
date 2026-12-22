import type { IIntern } from "./IIntern";
import type { IStore } from "./IStore";
import { charge } from "./charge";

export function releaseIntern(store: IStore, value: IIntern): void {
  if (--value.references !== 0) return;
  if (store.interned.get(value.digest) === value) store.interned.delete(value.digest);
  const data: unknown = value.result.value;
  if (data !== null && typeof data === "object" && store.values.get(data) === value)
    store.values.delete(data);
  store.bytes -= value.bytes;
  charge(store, value.owners, -1);
}
