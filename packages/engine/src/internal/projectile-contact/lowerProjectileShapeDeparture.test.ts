import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lowerProjectileShapeDeparture } from "./lowerProjectileShapeDeparture";

describe("lowerProjectileShapeDeparture", () => {
  test("steps a rounded value one binary64 step down", () => {
    const below = lowerProjectileShapeDeparture(1);
    assert.ok(below < 1);
    assert.equal(below, 1 - Number.EPSILON / 2);
    assert.equal(lowerProjectileShapeDeparture(0), -Number.MIN_VALUE);
  });

  test("opens the bound to minus infinity at the lowest finite value", () => {
    assert.equal(lowerProjectileShapeDeparture(-Number.MAX_VALUE), -Infinity);
  });
});
