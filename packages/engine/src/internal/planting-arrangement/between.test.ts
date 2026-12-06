import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { between } from "./between";

test("maps a unit sample linearly onto the interval", () => {
  assert.equal(between(2, 6, 0), 2);
  assert.equal(between(2, 6, 0.25), 3);
  assert.equal(between(2, 6, 1), 6);
});

test("collapses a degenerate interval to its one value", () => {
  assert.equal(between(1.5, 1.5, 0.7), 1.5);
});
