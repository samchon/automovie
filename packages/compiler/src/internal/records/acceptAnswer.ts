import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { IKept } from "./IKept";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { charge } from "./charge";
import { digestAnswer } from "./digestAnswer";
import { equalValues } from "./equalValues";
import { keepValue } from "./keepValue";
import { measureValue } from "./measureValue";

/**
 * Put a new answer into its record. An answer that equals the one before leaves
 * that object and its number, so nobody who read it runs again.
 *
 * @reference salsa-rs/salsa 72657530fc98d6440bfd46efec7abe6c042b6b14 (Apache-2.0 or MIT),
 *   `src/function/backdate.rs` lines 15 to 86. The rule is taken: an equal new value
 *   keeps the mark of the old one.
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
  if (before && !query.opaque && equalValues(before, fresh.answer))
    return before;
  const seconds: readonly IAutoMovieMotionInterval[] | null = before &&
    changedSeconds(record, before, fresh.answer);
  // Two runtime objects cannot be compared, so only `differs` can say that they are equal.
  if (before && query.opaque && seconds?.length === 0) return before;
  if (!query.opaque && fresh.answer.value !== null && typeof fresh.answer.value === "object"
      && !store.kept.has(fresh.answer.value))
    keepValue(store, fresh.answer.value, fresh.owners);
  const same: boolean = !before &&
    record.digest !== null &&
    record.digest === digestAnswer(store, fresh.answer);
  if (!same) {
    // Plain answers that differ while `differs` finds nothing differ outside time.
    record.step = seconds?.length ? { from: record.serial, seconds } : null;
    ++record.serial;
  }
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

function changedSeconds(
  record: IRecord,
  before: IAnswer,
  after: IAnswer,
): readonly IAutoMovieMotionInterval[] | null {
  if (!record.query.differs || before.value === null || after.value === null)
    return null;
  if (!equalValues({ ...before, value: null }, { ...after, value: null }))
    return null;
  return record.query.differs(before.value, after.value);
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
  const holder: object = value.value !== null && typeof value.value === "object"
    ? value.value
    : rest.value as object;
  if (!kept) owners.set(holder, value.bytes + rest.bytes);
  return {
    answer: { ...(rest.value as IAnswer), value: value.value } as IAnswer,
    owners,
  };
}
