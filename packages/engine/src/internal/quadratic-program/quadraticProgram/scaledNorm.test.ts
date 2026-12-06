import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scaledNorm } from "./scaledNorm";

describe("scaledNorm", () => {
  test("multiplies or divides each entry by its scale", () => {
    assert.equal(scaledNorm(Float64Array.of(3, 4), Float64Array.of(1, 1), false), 5);
    assert.equal(scaledNorm(Float64Array.of(1.5, 2), Float64Array.of(0.5, 0.5), false), 1.25);
    assert.equal(scaledNorm(Float64Array.of(3, 4), Float64Array.of(2, 2), true), 2.5);
  });

  test("keeps a norm whose squares overflow", () => {
    // |(3, 4) 2^1000| = 5 2^1000, though (4 2^1000)^2 is infinite.
    assert.equal(
      scaledNorm(Float64Array.of(3 * 2 ** 1000, 4 * 2 ** 1000), Float64Array.of(1, 1), false),
      5 * 2 ** 1000,
    );
  });

  test("reads zero for zero entries", () => {
    assert.equal(scaledNorm(Float64Array.of(0, -0), Float64Array.of(1, 1), false), 0);
    assert.equal(scaledNorm(new Float64Array(0), new Float64Array(0), true), 0);
  });
});
