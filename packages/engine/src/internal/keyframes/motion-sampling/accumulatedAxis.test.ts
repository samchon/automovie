import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { accumulatedAxis } from "./accumulatedAxis";

describe("accumulatedAxis", () => {
  test("divides the weighted sum by the weight, and leaves an unweighted axis unset", () => {
    assert.equal(accumulatedAxis({ weight: 0.5, weighted: 3 }), 6);
    assert.equal(accumulatedAxis({ weight: 0, weighted: 0 }), null);
  });
});
