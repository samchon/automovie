import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gauss } from "./gauss";

describe("gauss", () => {
  test("integrates polynomials up to degree seven exactly on any interval", () => {
    // Integral of x^6 over [0, 2] is 2^7 / 7.
    assert.ok(Math.abs(gauss((x: number) => x ** 6, 0, 2) - 128 / 7) <= 128 / 7 * 1e-14);
    // An odd degree-seven polynomial integrates to zero on a symmetric interval.
    assert.ok(Math.abs(gauss((x: number) => x ** 7 - 3 * x, -1.5, 1.5)) <= 1e-14);
    assert.ok(Math.abs(gauss(() => 1, 3, 5) - 2) <= 1e-15);
  });

  test("is not exact for degree eight, so its node count is four", () => {
    // Integral of x^8 over [-1, 1] is 2 / 9; four Gauss nodes miss it.
    assert.ok(Math.abs(gauss((x: number) => x ** 8, -1, 1) - 2 / 9) > 1e-4);
  });
});
