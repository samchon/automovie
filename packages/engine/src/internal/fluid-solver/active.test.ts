import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { active } from "./active";

test("is active on the half-open window [start, end)", () => {
  assert.equal(active(1, 2, 0.5), false);
  assert.equal(active(1, 2, 1), true);
  assert.equal(active(1, 2, 1.5), true);
  assert.equal(active(1, 2, 2), false);
});

test("never ends without an end", () => {
  assert.equal(active(1, null, 1e300), true);
  assert.equal(active(1, null, 0), false);
});
