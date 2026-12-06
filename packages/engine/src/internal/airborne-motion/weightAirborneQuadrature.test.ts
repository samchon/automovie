import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weightAirborneQuadrature } from "./weightAirborneQuadrature";

describe("weightAirborneQuadrature", (): void => {
  test("sums values times their weights", (): void => {
    // Simpson on [0, 2] for t^2: (1/3)(0 + 4*1 + 4) = 8/3.
    assert.equal(weightAirborneQuadrature([0, 1, 4], [1 / 3, 4 / 3, 1 / 3]), 8 / 3);
  });

  test("skips a zero weight even against an infinite value", (): void => {
    assert.equal(weightAirborneQuadrature([Infinity, 2], [0, 3]), 6);
    assert.equal(weightAirborneQuadrature([0, 2], [Infinity, 3]), 6);
  });
});
