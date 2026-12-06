import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateBernsteinRationalScalar } from "./evaluateBernsteinRationalScalar";

describe("evaluateBernsteinRationalScalar", () => {
  test("evaluates 2t / (1 + 2t) and its derivative 2 / (1 + 2t)^2", () => {
    const r = { numerator: [0, 2], denominator: [1, 3] };
    assert.equal(evaluateBernsteinRationalScalar(r, 0.5), 0.5);
    assert.equal(evaluateBernsteinRationalScalar(r, 0.5, true), 0.5);
    assert.equal(evaluateBernsteinRationalScalar(r, 0, true), 2);
  });

  test("rejects a zero denominator", () => {
    assert.throws(
      () =>
        evaluateBernsteinRationalScalar({ numerator: [1], denominator: [0] }, 0.5),
      /Nonpositive scalar denominator/,
    );
  });
});
