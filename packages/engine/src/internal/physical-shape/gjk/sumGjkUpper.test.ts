import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { sumGjkUpper } from "./sumGjkUpper";

describe("sumGjkUpper", () => {
  it("rounds an inexact sum up and keeps an exact or downward-rounded one", () => {
    assert.equal(sumGjkUpper(1, 2 ** -60), 1 + Number.EPSILON);
    assert.equal(sumGjkUpper(1, -(2 ** -60)), 1);
    assert.equal(sumGjkUpper(1, 2), 3);
  });

  it("returns the other operand, sign included, when one is zero", () => {
    assert.ok(Object.is(sumGjkUpper(0, -0), -0));
    assert.equal(sumGjkUpper(-0, 3), 3);
    assert.equal(sumGjkUpper(5, 0), 5);
  });
});
