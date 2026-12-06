import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSplitShare } from "./prepareSplitShare";

const split = prepareSplitShare(10, 20, 5);

test("gives the first joint up to its share and the next the rest within its limits", () => {
  assert.deepEqual(split(4), [4, 0]);
  assert.deepEqual(split(25), [10, 15]);
  assert.deepEqual(split(40), [10, 20]);
});

test("limits a negative rest by the negative limit", () => {
  assert.deepEqual(split(-12), [-10, -2]);
  assert.deepEqual(split(-30), [-10, -5]);
});
