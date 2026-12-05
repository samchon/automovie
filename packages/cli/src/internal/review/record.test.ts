import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { record } from "./record";

describe("record", () => {
  test("admits only a decoded JSON object", () => {
    const cases: readonly [unknown, boolean][] = [
      [JSON.parse("{}"), true],
      [JSON.parse('{"a":[1]}'), true],
      [JSON.parse("[]"), false],
      [JSON.parse("null"), false],
      [JSON.parse("1"), false],
      [JSON.parse('"text"'), false],
      [JSON.parse("true"), false],
    ];
    for (const [value, expected] of cases) assert.equal(record(value), expected);
  });
});
