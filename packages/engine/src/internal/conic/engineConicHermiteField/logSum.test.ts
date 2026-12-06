import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { logSum } from "./logSum";

test("reads the log of a positive sum, and minus infinity for no terms", (): void => {
  assert.equal(logSum(NUMBER, []), -Infinity);
  assert.ok(Math.abs(logSum(NUMBER, [0, Math.log(2), Math.log(3)]) - Math.log(6)) < 1e-15);
  assert.equal(logSum(NUMBER, [-800, -800]), -800 + Math.LN2);
});
