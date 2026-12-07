import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { dotXpbdSupportRows } from "./dotXpbdSupportRows";

describe("dotXpbdSupportRows", () => {
  test("sums the products over the first row's length", () => {
    assert.equal(dotXpbdSupportRows([1, 2, 3], [4, 5, 6]), 32);
    assert.equal(dotXpbdSupportRows([2], [3, 100]), 6);
    assert.equal(dotXpbdSupportRows([], [1]), 0);
  });
});
