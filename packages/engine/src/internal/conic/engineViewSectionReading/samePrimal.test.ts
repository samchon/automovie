import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { samePrimal } from "./samePrimal";

test("compares only the value, bit for bit", (): void => {
  assert.equal(samePrimal([2, 9, -1, 3, 0, 4], 2), true);
  assert.equal(samePrimal([2, 0, 0, 0, 0, 0], 2 + Number.EPSILON * 2), false);
  assert.equal(samePrimal([0.1 + 0.2, 0, 0, 0, 0, 0], 0.3), false);
});
