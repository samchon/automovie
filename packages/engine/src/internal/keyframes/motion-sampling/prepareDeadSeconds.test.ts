import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDeadSeconds } from "./prepareDeadSeconds";

describe("prepareDeadSeconds", () => {
  test("integrates a velocity that halves every halflife", () => {
    // ∫0^t e^(-λs) ds = (1 - e^(-λt)) / λ with λ = ln 2 / h.
    const h: number = 0.5;
    const seconds = prepareDeadSeconds(h);
    assert.equal(seconds(0), 0);
    assert.ok(Math.abs(seconds(h) - (0.5 * h) / Math.LN2) <= 1e-15);
    assert.ok(Math.abs(seconds(3 * h) - (0.875 * h) / Math.LN2) <= 1e-15);
    assert.ok(Math.abs(seconds(1e3) - h / Math.LN2) <= 1e-15);
  });

  test("carries the velocity undamped over an infinite halflife", () => {
    const seconds = prepareDeadSeconds(Infinity);
    assert.equal(seconds(2.5), 2.5);
  });
});
