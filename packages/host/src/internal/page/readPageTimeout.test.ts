import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPageTimeout } from "./readPageTimeout";

describe("readPageTimeout", () => {
  test("decodes command text from 1 to the timer limit of 2^31 - 1", () => {
    assert.equal(readPageTimeout("1", "Capture"), 1);
    assert.equal(readPageTimeout("600000", "Render"), 600_000);
    assert.equal(readPageTimeout("2147483647", "Capture"), 2_147_483_647);
  });

  test("refuses command text that is not a whole number in range, naming the command", () => {
    for (const host of ["Capture", "Render"] as const)
      for (const text of [
        "",
        "0",
        "-1",
        "abc",
        "1.5",
        "6e5",
        "0x10",
        " 5",
        "007",
        "2147483648",
      ])
        assert.throws(() => readPageTimeout(text, host), {
          message: `${host} --timeout-ms "${text}" is not a whole number of milliseconds from 1 to 2147483647`,
        });
  });
});
