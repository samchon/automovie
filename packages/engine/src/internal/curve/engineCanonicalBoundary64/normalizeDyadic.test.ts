import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizeDyadic } from "./normalizeDyadic";

describe("normalizeDyadic", () => {
  test("gives zero one representation", () => {
    assert.deepStrictEqual(normalizeDyadic(0n, 5), { n: 0n, e: 0 });
  });
  test("moves factors of two into the exponent", () => {
    // 12 * 2^-4 = 3 * 2^-2.
    assert.deepStrictEqual(normalizeDyadic(12n, -4), { n: 3n, e: -2 });
    // -8 * 2^0 = -1 * 2^3.
    assert.deepStrictEqual(normalizeDyadic(-8n, 0), { n: -1n, e: 3 });
  });
  test("keeps an odd numerator", () => {
    assert.deepStrictEqual(normalizeDyadic(7n, -9), { n: 7n, e: -9 });
  });
});
