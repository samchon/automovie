import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tippingPhysicalStanceBalance } from "./tippingPhysicalStanceBalance";

describe("tippingPhysicalStanceBalance", () => {
  // The tilt plus its horizontal rate |L| / I over omega must exceed the range.
  const base = { tilt: 0.3, momentum: { x: 3, y: 9, z: 4 }, inertia: 10, omega: 2, range: 0.5 };

  test("adds the rate's lead to the tilt", () => {
    // 0.3 + (5 / 10) / 2 = 0.55.
    assert.equal(tippingPhysicalStanceBalance(base), true);
    assert.equal(tippingPhysicalStanceBalance({ ...base, range: 0.56 }), false);
  });

  test("reads no rate without inertia", () => {
    assert.equal(tippingPhysicalStanceBalance({ ...base, inertia: 0 }), false);
    assert.equal(tippingPhysicalStanceBalance({ ...base, inertia: 0, tilt: 0.51 }), true);
  });
});
