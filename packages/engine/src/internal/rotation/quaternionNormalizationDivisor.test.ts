import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { quaternionNormalizationDivisor } from "./quaternionNormalizationDivisor";

describe("quaternionNormalizationDivisor", () => {
  test("keeps ordinary magnitudes unscaled", () => {
    assert.equal(quaternionNormalizationDivisor(1, -2, 3, 4), 1);
    assert.equal(quaternionNormalizationDivisor(2 ** 510, 0, 0, 2 ** -511), 1);
  });

  test("divides by the largest component above 2^510", () => {
    assert.equal(quaternionNormalizationDivisor(0, -(2 ** 600), 1, 0), 2 ** 600);
  });

  test("divides by the largest component below 2^-511", () => {
    assert.equal(quaternionNormalizationDivisor(2 ** -600, -(2 ** -700), 0, 0), 2 ** -600);
  });

  test("reads a three-component vector with w = 0", () => {
    assert.equal(quaternionNormalizationDivisor(0, 0, -(2 ** -520)), 2 ** -520);
  });

  test("keeps zero unscaled", () => {
    assert.equal(quaternionNormalizationDivisor(0, 0, 0, 0), 1);
  });
});
