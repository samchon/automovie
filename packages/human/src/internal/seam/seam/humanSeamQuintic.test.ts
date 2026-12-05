import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamQuintic } from "./humanSeamQuintic";

describe("humanSeamQuintic", () => {
  test("reproduces a quintic from its end values, slopes and second derivatives over a span h", () => {
    // p(x) = x^5 on [0, 2]: p(2) = 32, p'(2) = 80, p''(2) = 160, so p(2u) = 32 u^5.
    for (const u of [0, 0.25, 0.5, 0.8, 1])
      assert.ok(Math.abs(humanSeamQuintic([[0], [0], [0]], [[32], [80], [160]], 2, u)[0]! - 32 * u ** 5) < 1e-12);
  });

  test("clamps its parameter to the span", () => {
    const lo: number[][] = [
      [1, 2],
      [3, 4],
      [5, 6],
    ];
    const hi: number[][] = [
      [7, 8],
      [9, 1],
      [2, 3],
    ];
    assert.deepEqual(humanSeamQuintic(lo, hi, 1, -0.5), [1, 2]);
    assert.deepEqual(humanSeamQuintic(lo, hi, 1, 1.5), [7, 8]);
  });
});
