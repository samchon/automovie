import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { intern } from "./intern";

describe("intern", () => {
  test("numbers keys from zero in first-seen order and returns a known key's ordinal", () => {
    const table: Map<number, number> = new Map();
    assert.deepEqual([7, -3, 7, 0, -3, 12].map((key: number) => intern(table, key)), [0, 1, 0, 2, 1, 3]);
    assert.equal(table.size, 4);
  });

  test("treats negative and positive zero as one key", () => {
    const table: Map<number, number> = new Map();
    assert.equal(intern(table, -0), 0);
    assert.equal(intern(table, 0), 0);
  });
});
