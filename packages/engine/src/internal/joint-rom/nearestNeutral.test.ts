import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nearestNeutral } from "./nearestNeutral";

describe("nearestNeutral", () => {
  test("is 0 inside the range or without one, else the nearer endpoint", () => {
    assert.equal(nearestNeutral(null), 0);
    assert.equal(nearestNeutral({ min: -10, max: 20 }), 0);
    assert.equal(nearestNeutral({ min: 15, max: 40 }), 15);
    assert.equal(nearestNeutral({ min: -40, max: -15 }), -15);
  });
});
