import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { positive } from "./positive";

describe("positive", () => {
  test("admits any value above zero, Infinity included", () => {
    for (const value of [Number.MIN_VALUE, 1, Infinity]) assert.doesNotThrow(() => positive(value, "width"));
  });

  test("refuses zero, negative zero and below, naming the label", () => {
    for (const value of [0, -0, -1]) assert.throws(() => positive(value, "width"), /^Error: width must be > 0$/);
  });
});
