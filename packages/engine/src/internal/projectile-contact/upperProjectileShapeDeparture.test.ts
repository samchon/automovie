import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { upperProjectileShapeDeparture } from "./upperProjectileShapeDeparture";

describe("upperProjectileShapeDeparture", () => {
  test("steps a rounded value one binary64 step up", () => {
    assert.equal(upperProjectileShapeDeparture(1), 1 + Number.EPSILON);
    assert.equal(upperProjectileShapeDeparture(0), Number.MIN_VALUE);
  });

  test("opens the bound to infinity at the largest finite value", () => {
    assert.equal(upperProjectileShapeDeparture(Number.MAX_VALUE), Infinity);
  });
});
