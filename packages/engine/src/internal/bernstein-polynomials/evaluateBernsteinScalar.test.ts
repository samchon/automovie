import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateBernsteinScalar } from "./evaluateBernsteinScalar";

describe("evaluateBernsteinScalar", () => {
  test("returns the end coefficients at the chart ends", () => {
    assert.equal(evaluateBernsteinScalar([3, 9, -2], 0), 3);
    assert.equal(evaluateBernsteinScalar([3, 9, -2], 1), -2);
  });

  test("evaluates t^k from its one-hot top coefficient for every degree branch", () => {
    // B_n^n(t) = t^n.
    assert.equal(evaluateBernsteinScalar([7], 0.3), 7);
    assert.equal(evaluateBernsteinScalar([0, 1], 0.25), 0.25);
    assert.equal(evaluateBernsteinScalar([0, 0, 1], 0.5), 0.25);
    assert.equal(evaluateBernsteinScalar([0, 0, 0, 1], 0.5), 0.125);
    assert.equal(evaluateBernsteinScalar([0, 0, 0, 0, 0, 1], 0.5), 1 / 32);
  });

  test("evaluates a quintic's middle basis function", () => {
    // B_2^5(1/2) = 10 / 32.
    assert.equal(evaluateBernsteinScalar([0, 0, 1, 0, 0, 0], 0.5), 10 / 32);
  });
});
