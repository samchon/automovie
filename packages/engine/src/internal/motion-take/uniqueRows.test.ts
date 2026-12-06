import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { uniqueRows } from "./uniqueRows";

describe("uniqueRows", () => {
  const read = (row: unknown): string => String(row);
  test("returns each row's key once", () => {
    assert.deepEqual([...uniqueRows(["a", "b"], "rows", read)], ["a", "b"]);
  });
  test("refuses a non-array and a duplicate key at its index", () => {
    assert.throws(() => uniqueRows({}, "rows", read), { message: "take-schema: rows expected an array" });
    assert.throws(() => uniqueRows(["a", "b", "a"], "rows", read), { message: 'take-schema: rows[2] duplicates "a"' });
  });
  test("passes each row its own address", () => {
    const seen: string[] = [];
    uniqueRows([1, 2], "r", (row, path) => (seen.push(path), String(row)));
    assert.deepEqual(seen, ["r[0]", "r[1]"]);
  });
});
