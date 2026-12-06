import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { readGjkProductError } from "./readGjkProductError";

describe("readGjkProductError", () => {
  it("returns the exact rounding error of a b (TwoProduct)", () => {
    // (1 + 2^-30)² = 1 + 2^-29 + 2^-60 rounds to 1 + 2^-29.
    const a: number = 1 + 2 ** -30;
    assert.equal(readGjkProductError(a, a, a * a), 2 ** -60);
    assert.equal(readGjkProductError(a, -a, -a * a), -(2 ** -60));
    assert.equal(readGjkProductError(3, 7, 21), 0);
    // 0.1 * 3 = 0.30000000000000004 is above the exact product.
    assert.ok(readGjkProductError(0.1, 3, 0.1 * 3) < 0);
  });

  it("requests both endpoints with NaN outside the split's safe range", () => {
    assert.ok(Number.isNaN(readGjkProductError(2 ** -451, 3, 3 * 2 ** -451)));
    assert.ok(Number.isNaN(readGjkProductError(2 ** 451, 3, 3 * 2 ** 451)));
    assert.equal(readGjkProductError(2 ** -450, 3, 3 * 2 ** -450), 0);
  });
});
