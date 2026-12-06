import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crossJet } from "./crossJet";

test("differentiates the cross product by the product rule", (): void => {
  // a = (1 + s, 2 + p), b = (3, s): a x b = s + s^2 - 6 - 3p.
  const value = crossJet(
    [[1, 1, 0, 0, 0, 0], [2, 0, 1, 0, 0, 0]],
    [[3, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0]],
  );
  assert.deepEqual(value, [-6, 1, -3, 2, 0, 0]);
});
