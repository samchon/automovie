import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planDot } from "./planDot";

test("sums the products of matching plan components", () => {
  assert.equal(planDot({ x: 2, y: 3 }, { x: 5, y: -7 }), 2 * 5 + 3 * -7);
  assert.equal(planDot({ x: 1, y: 0 }, { x: 0, y: 1 }), 0);
});
