import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { sumAtMaximum } from "./sumAtMaximum";

test("sums logarithms at a gauge without overflow", (): void => {
  assert.ok(Math.abs(sumAtMaximum(NUMBER, [0, Math.log(2), Math.log(3)], Math.log(3)) - Math.log(6)) < 1e-15);
  // exp(1000) overflows; the gauge keeps log(2 e^1000) = 1000 + log 2.
  assert.equal(sumAtMaximum(NUMBER, [1000, 1000], 1000), 1000 + Math.LN2);
});
