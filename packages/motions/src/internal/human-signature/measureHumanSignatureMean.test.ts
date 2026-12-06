import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanSignatureMean } from "./measureHumanSignatureMean";

test("measureHumanSignatureMean averages a reading over the given instants", () => {
  assert.equal(measureHumanSignatureMean([0, 1, 2, 3], (t: number): number => 2 * t), 3);
  assert.equal(measureHumanSignatureMean([5], (): number => -4), -4);
});
