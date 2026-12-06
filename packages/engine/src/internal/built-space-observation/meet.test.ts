import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { meet } from "./meet";

void test("intersects two open intervals", (): void => {
  assert.deepEqual(meet({ lo: 0, hi: 3 }, { lo: 1, hi: 5 }), { lo: 1, hi: 3 });
  assert.deepEqual(meet({ lo: -Infinity, hi: Infinity }, { lo: 2, hi: 4 }), { lo: 2, hi: 4 });
});

void test("answers null for an empty or touching overlap or a missing side", (): void => {
  assert.equal(meet({ lo: 0, hi: 1 }, { lo: 1, hi: 2 }), null);
  assert.equal(meet({ lo: 0, hi: 1 }, { lo: 2, hi: 3 }), null);
  assert.equal(meet(null, { lo: 0, hi: 1 }), null);
  assert.equal(meet({ lo: 0, hi: 1 }, null), null);
});
