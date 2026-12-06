import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { compareNullable } from "./compareNullable";

void test("orders null before every number and numbers ascending", (): void => {
  assert.equal(compareNullable(null, null), 0);
  assert.equal(compareNullable(null, -5), -1);
  assert.equal(compareNullable(0, null), 1);
  assert.equal(compareNullable(1.5, 1), 0.5);
  assert.equal(compareNullable(2, 2), 0);
  assert.deepEqual([3, null, 1, null].sort(compareNullable), [null, null, 1, 3]);
});
