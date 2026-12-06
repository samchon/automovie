import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inside } from "./inside";

test("admits integer indices in [0, limit)", () => {
  assert.equal(inside(0, 3), true);
  assert.equal(inside(2, 3), true);
});

test("refuses negative, past-the-end, fractional and unsafe indices", () => {
  assert.equal(inside(-1, 3), false);
  assert.equal(inside(3, 3), false);
  assert.equal(inside(1.5, 3), false);
  assert.equal(inside(2 ** 53, Infinity), false);
});
