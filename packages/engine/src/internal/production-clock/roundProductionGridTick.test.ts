import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundProductionGridTick } from "./roundProductionGridTick";

describe("roundProductionGridTick", (): void => {
  test("rounds exact quotients unchanged and others to the nearest tick", (): void => {
    assert.equal(roundProductionGridTick(10n, 5n), 2n);
    assert.equal(roundProductionGridTick(11n, 5n), 2n);
    assert.equal(roundProductionGridTick(13n, 5n), 3n);
  });

  test("rounds a half up, toward +∞, on both signs", (): void => {
    assert.equal(roundProductionGridTick(5n, 2n), 3n);
    assert.equal(roundProductionGridTick(-5n, 2n), -2n);
    assert.equal(roundProductionGridTick(-7n, 2n), -3n);
  });

  test("rounds a negative non-half by the floor remainder", (): void => {
    // −11 / 5 = −2.2 → −2; −13 / 5 = −2.6 → −3.
    assert.equal(roundProductionGridTick(-11n, 5n), -2n);
    assert.equal(roundProductionGridTick(-13n, 5n), -3n);
  });
});
