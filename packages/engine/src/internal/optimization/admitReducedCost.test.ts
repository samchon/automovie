import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
