import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readPageTimeout } from "./readPageTimeout";

describe("readPageTimeout", () => {
  test("uses a two-minute default and keeps a caller's number as given", () => {
    assert.equal(readPageTimeout(undefined), 2 * 60 * 1000);
    assert.equal(readPageTimeout(42_500), 42_500);
  });

  test("decodes command text from 1 to the timer limit of 2^31 - 1", () => {
    assert.equal(readPageTimeout("1"), 1);
    assert.equal(readPageTimeout("600000"), 600_000);
    assert.equal(readPageTimeout(String(2 ** 31 - 1)), 2 ** 31 - 1);
  });

  test("refuses command text that is not a whole number in range", () => {
    for (const text of ["", "0", "-1", "abc", "1.5", "6e5", "0x10", " 5", "007", String(2 ** 31)])
      assert.throws(() => readPageTimeout(text), {
        message: `Page --timeout-ms "${text}" must be a whole number from 1 to ${2 ** 31 - 1} milliseconds`,
      });
  });
});
