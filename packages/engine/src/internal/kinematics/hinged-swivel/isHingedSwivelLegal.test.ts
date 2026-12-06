import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { isHingedSwivelLegal } from "./isHingedSwivelLegal";

describe("isHingedSwivelLegal", () => {
  test("reads legality from a zero overshoot without a positive-part test", () => {
    assert.equal(isHingedSwivelLegal({ overshoot: 0, deviation: 5 }), true);
    assert.equal(isHingedSwivelLegal({ overshoot: 1e-9, deviation: 5 }), false);
  });

  test("lets a positive-part test decide over the overshoot", () => {
    assert.equal(
      isHingedSwivelLegal({ overshoot: 3, deviation: 0, positive: () => false }),
      true,
    );
    assert.equal(
      isHingedSwivelLegal({ overshoot: 0, deviation: 0, positive: () => true }),
      false,
    );
  });
});
