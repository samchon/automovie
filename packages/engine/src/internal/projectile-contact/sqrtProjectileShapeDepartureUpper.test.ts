import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sqrtProjectileShapeDepartureUpper } from "./sqrtProjectileShapeDepartureUpper";

describe("sqrtProjectileShapeDepartureUpper", () => {
  test("bounds the square root from above so its square covers the input", () => {
    for (const square of [2, 3, 0.1, 1e-300, 7.5e10]) {
      const root = sqrtProjectileShapeDepartureUpper(square);
      assert.ok(root >= Math.sqrt(square), String(square));
      // The bound's exact square is at least the input: its rounded square
      // lies no more than one step below it.
      assert.ok(root * root >= square || root * root * (1 + Number.EPSILON) >= square, String(square));
      assert.ok(root - Math.sqrt(square) <= 4 * Number.EPSILON * Math.sqrt(square), String(square));
    }
  });

  test("keeps zero and infinity", () => {
    assert.equal(sqrtProjectileShapeDepartureUpper(0), 0);
    assert.equal(sqrtProjectileShapeDepartureUpper(Infinity), Infinity);
  });
});
