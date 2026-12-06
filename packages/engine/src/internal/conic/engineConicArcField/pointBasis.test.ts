import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { pointBasis } from "./pointBasis";

test("normalizes the extents by the larger one and forms the Bernstein terms", (): void => {
  // t = 1/2, w = 1: s^2 + 2wts = 3/4 on both sides and the denominator is 1.
  assert.deepEqual(pointBasis(NUMBER, 4, 2, 1, 0.5), {
    a: 1,
    b: 0.5,
    gauge: 4,
    left: 0.75,
    right: 0.75,
    denominator: 1,
  });
  // At t = 0 only the first Bernstein term remains.
  assert.deepEqual(pointBasis(NUMBER, 1, 8, 3, 0), { a: 0.125, b: 1, gauge: 8, left: 1, right: 0, denominator: 1 });
});
