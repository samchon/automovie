import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { subtractDyadic } from "./subtractDyadic";

describe("subtractDyadic", () => {
  test("aligns exponents before subtracting", () => {
    // 3/4 - 1/2 = 1/4.
    assert.deepStrictEqual(
      subtractDyadic({ n: 3n, e: -2 }, { n: 1n, e: -1 }),
      { n: 1n, e: -2 },
    );
  });
  test("cancels exactly to the canonical zero", () => {
    assert.deepStrictEqual(
      subtractDyadic({ n: 1n, e: 0 }, { n: 1n, e: 0 }),
      { n: 0n, e: 0 },
    );
  });
  test("keeps negative differences and scales far below binary64", () => {
    assert.deepStrictEqual(
      subtractDyadic({ n: 1n, e: -2 }, { n: 1n, e: 0 }),
      { n: -3n, e: -2 },
    );
    // 2^-1074 - 2^-2000 has no binary64 cancellation.
    const difference = subtractDyadic({ n: 1n, e: -1074 }, { n: 1n, e: -2000 });
    assert.deepStrictEqual(difference, { n: (1n << 926n) - 1n, e: -2000 });
  });
});
