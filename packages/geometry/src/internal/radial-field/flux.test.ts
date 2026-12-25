import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { flux } from "./flux";

describe("flux", () => {
  test("evaluates the quadratic and cubic primitives in the squared-radius ratio", () => {
    // t = s / radius2 = 0.5 with q0 = 1.
    assert.ok(Math.abs(flux(2, 1, 4, 2) - (1 / 2 - 1 / 4 + 1 / 24)) <= 1e-16);
    assert.equal(flux(2, 1, 4, 3), 1 / 2 - 3 / 8 + 1 / 8 - 1 / 64);
  });

  test("equals the divided difference of any power", () => {
    for (const power of [1, 5, 12]) {
      const [q0, t] = [0.9, 0.3];
      const expected: number = (q0 ** (power + 1) - (q0 - t) ** (power + 1)) / (2 * (power + 1) * t);
      assert.ok(Math.abs(flux(t * 4, q0, 4, power) - expected) <= 1e-15);
    }
  });
  test("starts at q0^power / 2 at the centre", () => {
    assert.equal(flux(0, 0.5, 2, 2), 0.125);
    assert.equal(flux(0, 0.5, 2, 3), 0.0625);
  });
});
