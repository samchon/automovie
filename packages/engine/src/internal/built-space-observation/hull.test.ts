import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { hull } from "./hull";

void test("spans every present interval and skips the absent ones", (): void => {
  assert.deepEqual(hull([null, { lo: 1, hi: 2 }, { lo: -1, hi: 1.5 }, null]), { lo: -1, hi: 2 });
  const only = { lo: 3, hi: 4 };
  assert.equal(hull([null, only]), only);
  assert.equal(hull([null, null]), null);
});
