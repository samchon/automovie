import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ownArchetypeRecordKeys } from "./ownArchetypeRecordKeys";

test("record keys follow enumeration order and omit symbols, inherited and hidden properties", (): void => {
  const symbol: unique symbol = Symbol("metadata");
  const record = { second: 2, 2: 2, 1: 1, first: 1, [symbol]: 0 };
  Object.defineProperty(record, "hidden", { value: 3 });
  Object.setPrototypeOf(record, { inherited: 4 });

  assert.deepEqual(ownArchetypeRecordKeys(record), ["1", "2", "second", "first"]);
  assert.deepEqual(ownArchetypeRecordKeys({}), []);
});
