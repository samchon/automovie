import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHoldingArc } from "./prepareHoldingArc";

describe("prepareHoldingArc", () => {
  test("returns the arc holding a swivel, lifted to the swivel's turn", () => {
    const holding = prepareHoldingArc([{ from: 10, to: 20 }]);
    assert.deepEqual(holding(375), { from: 370, to: 380 });
    assert.equal(holding(25), null);
  });
});
