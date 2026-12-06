import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { touchdownPhysicalStanceBalance } from "./touchdownPhysicalStanceBalance";

describe("touchdownPhysicalStanceBalance", () => {
  // The touch load is 5% of the weight: 40 N for 800 N.
  const base = { load: 50, weight: 800, cleared: true, descending: true, since: undefined, seconds: 2, dt: 0.01 };

  test("needs a cleared, descending foot over the touch load", () => {
    assert.deepEqual(touchdownPhysicalStanceBalance({ ...base, cleared: false }), { landed: false });
    assert.deepEqual(touchdownPhysicalStanceBalance({ ...base, descending: false }), { landed: false });
    assert.deepEqual(touchdownPhysicalStanceBalance({ ...base, load: 40 }), { landed: false });
  });

  test("starts the touch now and lands it after one substep", () => {
    assert.deepEqual(touchdownPhysicalStanceBalance(base), { since: 2, landed: false });
    assert.deepEqual(touchdownPhysicalStanceBalance({ ...base, since: 1.99 }), { since: 1.99, landed: true });
  });
});
