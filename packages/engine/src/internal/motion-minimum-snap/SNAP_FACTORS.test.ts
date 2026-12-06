import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { SNAP_FACTORS } from "./SNAP_FACTORS";

describe("SNAP_FACTORS", () => {
  test("is the fourth-derivative factor n! / (n - 4)! of x^n for n from 4 to 7", () => {
    const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));
    assert.deepEqual(SNAP_FACTORS, [4, 5, 6, 7].map((n) => factorial(n) / factorial(n - 4)));
  });
});
