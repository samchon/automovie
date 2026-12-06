import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInertialValue } from "./prepareInertialValue";

describe("prepareInertialValue", () => {
  test("starts at the offset with its velocity and reaches 0 at the end", () => {
    const value = prepareInertialValue(1, 2, 2, true);
    assert.equal(value(0), 1);
    assert.equal(value(-1), 1);
    // s = 1: 9/16 - 1/4.
    assert.equal(value(1), 5 / 16);
    assert.equal(value(2), 0);
    assert.equal(value(3), 0);
    const h: number = 1e-7;
    assert.ok(Math.abs((value(h) - value(0)) / h - 2) <= 1e-5);
  });

  test("reads 0 throughout when the homing end underflows to the cut", () => {
    // -5x / v = -5 * 2^-1074 / -1e300 rounds to 0.
    const value = prepareInertialValue(Number.MIN_VALUE, -1e300, 1, false);
    assert.equal(value(0), 0);
    assert.equal(value(0.5), 0);
  });
});
