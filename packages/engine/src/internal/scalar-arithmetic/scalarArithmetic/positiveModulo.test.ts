import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { positiveModulo } from "./positiveModulo";

describe("positiveModulo", () => {
  test("wraps into [0, period)", () => {
    assert.equal(positiveModulo(370, 360), 10);
    assert.equal(positiveModulo(-10, 360), 350);
    assert.equal(positiveModulo(720, 360), 0);
  });

  test("returns 0, not the period, when a tiny negative remainder rounds up", () => {
    assert.equal(positiveModulo(-1e-20, 360), 0);
  });
});
