import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { upperAirborneQuadratureSum } from "./upperAirborneQuadratureSum";

describe("upperAirborneQuadratureSum", (): void => {
  test("returns an exact sum unchanged", (): void => {
    assert.equal(upperAirborneQuadratureSum(1, 2), 3);
    assert.equal(upperAirborneQuadratureSum(0, 5), 5);
    assert.equal(upperAirborneQuadratureSum(5, 0), 5);
  });

  test("rounds an inexact sum up to the next double when the rounding lost value", (): void => {
    // 1 + 2^-53 rounds to 1 (ties to even), losing 2^-53: the bound steps to 1 + 2^-52.
    assert.equal(upperAirborneQuadratureSum(1, 2 ** -53), 1 + 2 ** -52);
  });

  test("keeps a sum whose rounding gained value", (): void => {
    // 1 + 3 * 2^-53 rounds up to 1 + 2^-51, above the exact sum.
    assert.equal(upperAirborneQuadratureSum(1, 3 * 2 ** -53), 1 + 2 ** -51);
  });

  test("overflows to Infinity past the largest double", (): void => {
    assert.equal(upperAirborneQuadratureSum(Number.MAX_VALUE, 2 ** 969), Infinity);
  });
});
