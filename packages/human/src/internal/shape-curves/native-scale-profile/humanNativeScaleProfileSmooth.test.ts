import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanNativeScaleProfileSmooth } from "./humanNativeScaleProfileSmooth";

describe("humanNativeScaleProfileSmooth", () => {
  test("reads 6t^5 - 15t^4 + 10t^3 inside the unit interval, one half at its middle", () => {
    assert.equal(humanNativeScaleProfileSmooth(0.5), 0.5);
    for (const t of [0.1, 0.35, 0.8]) assert.ok(Math.abs(humanNativeScaleProfileSmooth(t) - (6 * t ** 5 - 15 * t ** 4 + 10 * t ** 3)) < 1e-15);
  });

  test("holds 0 at and before the interval and 1 at and after it", () => {
    assert.deepEqual([-2, 0, 1, 9].map(humanNativeScaleProfileSmooth), [0, 0, 1, 1]);
  });
});
