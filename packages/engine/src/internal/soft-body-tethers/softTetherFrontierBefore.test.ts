import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softTetherFrontierBefore } from "./softTetherFrontierBefore";

describe("softTetherFrontierBefore", () => {
  test("puts the nearer entry first", () => {
    assert.equal(softTetherFrontierBefore({ distance: 1, particle: 9 }, { distance: 2, particle: 0 }), true);
    assert.equal(softTetherFrontierBefore({ distance: 2, particle: 0 }, { distance: 1, particle: 9 }), false);
  });

  test("breaks a distance tie by the lower particle", () => {
    assert.equal(softTetherFrontierBefore({ distance: 1, particle: 3 }, { distance: 1, particle: 4 }), true);
    assert.equal(softTetherFrontierBefore({ distance: 1, particle: 4 }, { distance: 1, particle: 3 }), false);
    assert.equal(softTetherFrontierBefore({ distance: 1, particle: 4 }, { distance: 1, particle: 4 }), false);
  });
});
