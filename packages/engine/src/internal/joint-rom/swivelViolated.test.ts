import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { swivelViolated } from "./swivelViolated";

describe("swivelViolated", (): void => {
  test("is violated exactly when a + hypot(b, c), the sinusoid's peak, is positive", (): void => {
    // Peak 0 touches the bound without crossing it.
    assert.equal(swivelViolated({ a: -1, b: 0.6, c: 0.8 }), false);
    assert.equal(swivelViolated({ a: -0.9, b: 0.6, c: 0.8 }), true);
    assert.equal(swivelViolated({ a: -2, b: 1, c: 1 }), false);
    assert.equal(swivelViolated({ a: 0.1, b: 0, c: 0 }), true);
  });
});
