import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { flux } from "./flux";

describe("flux", () => {
  test("evaluates the quadratic and cubic primitives in the squared-radius ratio", () => {
    // t = s / radius2 = 0.5 with q0 = 1.
    assert.ok(Math.abs(flux(2, 1, 4, 2) - (1 / 2 - 1 / 4 + 1 / 24)) <= 1e-16);
    assert.equal(flux(2, 1, 4, 3), 1 / 2 - 3 / 8 + 1 / 8 - 1 / 64);
  });

  test("starts at q0^power / 2 at the centre", () => {
    assert.equal(flux(0, 0.5, 2, 2), 0.125);
    assert.equal(flux(0, 0.5, 2, 3), 0.0625);
  });
});
