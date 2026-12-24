import { digestPart } from "../content";
import type { IKept } from "./IKept";
import type { IStore } from "./IStore";

/** Note that a value was answered, so that an input made of it needs no walk again. */
export function keepValue(
  store: IStore,
  value: object,
  owners: ReadonlyMap<object, number>,
): IKept {
  let digest: string | null | undefined;
  const kept: IKept = {
    owners,
    get digest(): string | null {
      if (digest === undefined) digest = digestPart(value, store.kept);
      return digest;
    },
  };
  store.kept.set(value, kept);
  return kept;
}
