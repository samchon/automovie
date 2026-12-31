import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { releaseHint } from "./releaseHint";
import { replaceOwners } from "./replaceOwners";

/** Replace what one part of a record holds. An object that several records hold counts once. */
export function charge(
  store: IStore,
  record: IRecord,
  part: keyof IRecord["owners"],
  owners: ReadonlyMap<object, number>,
): void {
  // A settled answer can be forwarded into the same record again.
  // Its immutable owner table already accounts for this reference.
  if (part === "answer" && record.owners.answer === owners) return;
  replaceOwners(store, record.owners[part], owners);
  record.owners[part] = owners;
  if (part === "answer" && record.hint &&
      (!record.answer || record.answer.success || record.answer.value !== null))
    releaseHint(store, record);
}

