import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { insideProjectileRoundContact } from "./insideProjectileRoundContact";

describe("insideProjectileRoundContact", () => {
  test("admits a projection from zero through the squared length, both ends included", () => {
    assert.equal(insideProjectileRoundContact(f(0n), f(4n)), true);
    assert.equal(insideProjectileRoundContact(f(3n, 2n), f(4n)), true);
    assert.equal(insideProjectileRoundContact(f(4n), f(4n)), true);
  });

  test("refuses a projection before the start or past the end", () => {
    assert.equal(insideProjectileRoundContact(f(-1n, 8n), f(4n)), false);
    assert.equal(insideProjectileRoundContact(f(9n, 2n), f(4n)), false);
  });
});
