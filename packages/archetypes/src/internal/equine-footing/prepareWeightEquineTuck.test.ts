import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWeightEquineTuck } from "./prepareWeightEquineTuck";

describe("prepareWeightEquineTuck", (): void => {
  const weight: ReturnType<typeof prepareWeightEquineTuck> =
    prepareWeightEquineTuck();

  test("raises a fore's tuck from its liftoff to takeoff and lowers it from mid-flight to its landing", (): void => {
    // Liftoff 0, takeoff 1, first landing 3, own landing 4: mid-flight is 2.
    assert.equal(weight(0, 0, 1, 3, 4), 0);
    assert.equal(weight(0.5, 0, 1, 3, 4), 0.5);
    assert.equal(weight(1, 0, 1, 3, 4), 1);
    assert.equal(weight(2, 0, 1, 3, 4), 1);
    assert.equal(weight(3, 0, 1, 3, 4), 0.5);
    assert.equal(weight(4, 0, 1, 3, 4), 0);
  });

  test("raises a hind's tuck from takeoff to the first landing and lowers it to its own", (): void => {
    assert.equal(weight(1, 0, 1, 3, 4, false), 0);
    assert.equal(weight(2, 0, 1, 3, 4, false), 0.5);
    assert.equal(weight(3, 0, 1, 3, 4, false), 1);
    assert.equal(weight(3.5, 0, 1, 3, 4, false), 0.5);
    assert.equal(weight(4, 0, 1, 3, 4, false), 0);
  });

  test("is fully raised at once when the liftoff is not before takeoff, and never when the landing is not after mid-flight", (): void => {
    assert.equal(weight(1, 1, 1, 3, 4), 1);
    assert.equal(weight(1.5, 0, 1, 3, 2), 0);
  });
});
