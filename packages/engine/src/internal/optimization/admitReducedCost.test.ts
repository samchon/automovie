import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { admitReducedCost } from "./admitReducedCost";

describe("admitReducedCost", () => {
  test("passes a finite reduced cost through unchanged", () => {
    assert.equal(admitReducedCost(-3.5), -3.5);
    assert.ok(Object.is(admitReducedCost(-0), -0));
  });

  test("throws for either overflowing infinity", () => {
    assert.throws(() => admitReducedCost(Number.MAX_VALUE * 2), /overflow/);
    assert.throws(() => admitReducedCost(-Number.MAX_VALUE * 2), /overflow/);
  });
});
