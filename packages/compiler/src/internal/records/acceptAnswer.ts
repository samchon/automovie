import type { IAnswer } from "./IAnswer";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { digestAnswer } from "./digestAnswer";
import { equalValues } from "./equalValues";
import { freezePlain } from "./freezePlain";
import { keepValue } from "./keepValue";
import { measureValue } from "./measureValue";

/**
 * Put a new answer into its record. An answer that equals the one before leaves
 * that object and its number, so nobody who read it runs again.
 *
 * @reference [Salsa](https://github.com/salsa-rs/salsa): backdating equal recomputed values to preserve downstream revision stamps.
 */
export function acceptAnswer(
  store: IStore,
  record: IRecord,
  answer: IAnswer,
): IAnswer {
  const { query, answer: before }: IRecord = record;
  const fresh: { readonly answer: IAnswer; readonly owners: ReadonlyMap<object, number> } = query.opaque
    ? ownOpaque(store, answer)
    : ownPlain(store, answer);
  if (before && (query.opaque
    ? equalObjects(query, before, fresh.answer)
    : equalValues(before, fresh.answer)))
    return before;
  record.frozen = !query.opaque && query.frozen
    ? freezePlain(fresh.answer)
    : false;
  if (!query.opaque && fresh.answer.value !== null && typeof fresh.answer.value === "object"
      && !store.kept.has(fresh.answer.value))
    keepValue(store, fresh.answer.value, fresh.owners);
  const same: boolean = !before &&
    record.digest !== null &&
    record.digest === digestAnswer(store, fresh.answer);
  if (!same) ++record.serial;
  record.digest = null;
  record.answer = fresh.answer;
  charge(
    store,
    record,
    "answer",
    new Map([...fresh.owners, [fresh.answer, 8]]),
  );
  return fresh.answer;
}

/** Two runtime objects cannot be compared here, so only their computation can say that they are equal. */
function equalObjects(query: IQuery, before: IAnswer, after: IAnswer): boolean {
  return query.equals !== undefined && before.value !== null && after.value !== null &&
    equalValues({ ...before, value: null }, { ...after, value: null }) &&
    query.equals(before.value, after.value);
}

function ownOpaque(
  store: IStore,
  answer: IAnswer,
): { readonly answer: IAnswer; readonly owners: ReadonlyMap<object, number> } {
  if (
    answer.value !== null &&
    typeof answer.value === "object" &&
    store.handles.has(answer.value)
  )
    throw new Error("A query handle escaped its request");
  return { answer, owners: new Map() };
}

/** Take the value apart from its warnings and errors, because an input is made of the value alone. */
function ownPlain(
  store: IStore,
  answer: IAnswer,
): { readonly answer: IAnswer; readonly owners: ReadonlyMap<object, number> } {
  const value: ReturnType<typeof measureValue> = measureValue(
    store,
    answer.value,
  );
  const rest: ReturnType<typeof measureValue> = measureValue(store, {
    ...answer,
    value: null,
  });
  const owners: Map<object, number> = new Map([
    ...value.owners,
    ...rest.owners,
  ]);
  const kept: IKept | undefined = value.value !== null && typeof value.value === "object"
    ? store.kept.get(value.value)
    : undefined;
  // Separate metadata owner from payload buffer owners so a raw ArrayBuffer answer
  // never overwrites its payload byte count in `owners`.
  const holder: object =
    value.value !== null &&
    typeof value.value === "object" &&
    !owners.has(value.value)
      ? value.value
      : rest.value as object;
  if (!kept) owners.set(holder, value.bytes + rest.bytes);
  return {
    answer: { ...(rest.value as IAnswer), value: value.value } as IAnswer,
    owners,
  };
}
