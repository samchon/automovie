import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { within } from "./within";

test("narrows an interval to the overlap with the bounds", () => {
  assert.deepEqual(within({ lo: 0, hi: 10 }, 2, 20), { lo: 2, hi: 10 });
  assert.deepEqual(within({ lo: 0, hi: 10 }, -Infinity, 4), { lo: 0, hi: 4 });
});

test("keeps a single shared point and drops a miss", () => {
  assert.deepEqual(within({ lo: 0, hi: 10 }, 10, 20), { lo: 10, hi: 10 });
  assert.equal(within({ lo: 0, hi: 10 }, 11, 20), null);
});
