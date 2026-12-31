import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { restrictBernsteinScalar } from "./restrictBernsteinScalar";
import { splitBernsteinScalar } from "./splitBernsteinScalar";

describe("restrictBernsteinScalar", () => {
  test("restricts t^2 to its middle half", () => {
    // ((1 + 2 s) / 4)^2 = 1/16 + s/4 + s^2/4 has the coefficients 1/16, 3/16 and 9/16.
    assert.deepEqual(restrictBernsteinScalar([0, 0, 1], 0.25, 0.75), [1 / 16, 3 / 16, 9 / 16]);
  });

  test("keeps the bits of two successive splits and leaves its coefficients alone", () => {
    const c: number[] = [0.1, -7, 1 / 3, 1e8, 2e-9];
    for (const [a, b] of [[0.1, 0.7], [1 / 3, 1], [0, 0.4]] as const) {
      const [head] = splitBernsteinScalar(c, b);
      const [, expected] = splitBernsteinScalar(head, a / b);
      assert.deepEqual(restrictBernsteinScalar(c, a, b), expected);
    }
    assert.deepEqual(c, [0.1, -7, 1 / 3, 1e8, 2e-9]);
  });

  test("rejects an empty, reversed or out-of-chart interval", () => {
    for (const [a, b] of [[0.5, 0.5], [0.6, 0.4], [-0.1, 0.5], [0.5, 1.1]] as const)
      assert.throws(
        () => restrictBernsteinScalar([0, 1], a, b),
        /^Error: A restriction must lie in its original chart$/,
      );
  });
});
