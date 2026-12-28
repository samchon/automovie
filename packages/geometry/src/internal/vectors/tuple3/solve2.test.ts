import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { solve2 } from "./solve2";

describe("solve2", () => {
  test("solves a general 2 by 2 system", () => {
    // [[2, 1], [1, 3]] (1, 2) = (4, 7).
    assert.deepStrictEqual(solve2(2, 1, 1, 3, [4, 7]), [1, 2]);
  });

  test("refuses a singular matrix", () => {
    assert.strictEqual(solve2(1, 2, 2, 4, [1, 2]), null);
  });

  test("refuses a determinant that rounding leaves of zero, in any unit", () => {
    for (const unit of [2 ** -200, 1, 2 ** 200]) {
      assert.strictEqual(solve2(unit, unit, 1, 1 + 1e-15, [1, 1]), null);
      assert.notStrictEqual(solve2(unit, unit, 1, 1 + 1e-12, [1, 1]), null);
    }
  });

  test("equilibrates extreme-scale systems without determinant underflow or overflow", () => {
    const tiny: number = powerOfTwo(-600);
    const huge: number = powerOfTwo(600);
    assert.deepStrictEqual(solve2(tiny, 0, 0, tiny, [tiny, 2 * tiny]), [1, 2]);
    assert.deepStrictEqual(solve2(huge, 0, 0, huge, [3 * huge, -huge]), [3, -1]);
    assert.deepStrictEqual(solve2(tiny, 0, 0, huge, [tiny, huge]), [1, 1]);
    // Well-scaled matrix 2I with extreme right-hand side [MAX, 0] must scale r instead of overflowing numerator.
    assert.deepStrictEqual(solve2(2, 0, 0, 2, [Number.MAX_VALUE, 0]), [Number.MAX_VALUE / 2, 0]);
    // Independent right-hand side scaling preserves small second coordinate alongside MAX_VALUE.
    assert.deepStrictEqual(
      solve2(1, 0, 0, 1, [Number.MAX_VALUE, powerOfTwo(-60)]),
      [Number.MAX_VALUE, powerOfTwo(-60)],
    );
  });
});
