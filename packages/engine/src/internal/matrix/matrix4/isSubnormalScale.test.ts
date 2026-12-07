import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { isSubnormalScale } from "./isSubnormalScale";

describe("isSubnormalScale", () => {
  test("accepts positive subnormal scales", () => {
    assert.equal(isSubnormalScale(2 ** -1023), true);
    assert.equal(isSubnormalScale(Number.MIN_VALUE), true);
  });

  test("rejects the smallest normal scale", () => {
    assert.equal(isSubnormalScale(2 ** -1022), false);
  });

  test("rejects zero and negative scales", () => {
    assert.equal(isSubnormalScale(0), false);
    assert.equal(isSubnormalScale(-Number.MIN_VALUE), false);
  });
});
