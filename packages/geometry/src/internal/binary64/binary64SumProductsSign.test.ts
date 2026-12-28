import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { binary64SumProductsSign } from "./binary64SumProductsSign";

describe("binary64SumProductsSign", () => {
  test("sees a term that rounding absorbs", () => {
    // 1e16 + 1 - 1e16 rounds to 0 in binary64, but the exact sum is 1.
    assert.equal(1e16 + 1 - 1e16, 0);
    assert.equal(binary64SumProductsSign([[1e16], [1], [-1e16]]), 1);
    assert.equal(binary64SumProductsSign([[-1e16], [-1], [1e16]]), -1);
  });

  test("decides the exact sign of 0.1 × 3 - 0.3", () => {
    // The double 0.1 exceeds 1/10 by 5.55e-18, so 0.1 × 3 exceeds 3/10 by
    // 1.67e-17 while the double 0.3 lies 1.11e-17 below it.
    assert.equal(binary64SumProductsSign([[0.1, 3], [-0.3]]), 1);
  });

  test("reads an empty term as one and an empty sum as zero", () => {
    assert.equal(binary64SumProductsSign([[], [-1]]), 0);
    assert.equal(binary64SumProductsSign([]), 0);
    assert.equal(binary64SumProductsSign([[0, 5], [-0]]), 0);
  });

  test("keeps products far below the smallest subnormal", () => {
    assert.equal(binary64SumProductsSign([[Number.MIN_VALUE, Number.MIN_VALUE]]), 1);
    // Half of three least subnormals rounds up to two of them, so the rounded
    // product 9.9e-24 lies above 8e-24 while the exact 7.4e-24 lies below it.
    assert.equal(binary64SumProductsSign([[3 * Number.MIN_VALUE, 0.5, 1e300], [-8e-24]]), -1);
  });

  test("keeps the sign of products beyond the greatest value", () => {
    assert.equal(binary64SumProductsSign([[1e200, 1e200], [-1e200, 1e200], [-1]]), -1);
    assert.equal(binary64SumProductsSign([[1e200, 1e200], [1]]), 1);
  });

  test("agrees with integer arithmetic on nearly cancelling sums", () => {
    // Points on or a few units in the last place beside a line through the
    // others, whose orientation is smaller than its rounding error.
    let state: number = 1;
    const draw = (): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state;
    };
    const signs: Set<number> = new Set();
    for (let round: number = 0; round < 2000; ++round) {
      const [ax, ay, bx, by]: number[] = [draw(), draw(), draw(), draw()];
      // Coordinates are integers below 2^53 scaled by 2^-32, so products are exact as integers.
      const cx: number = 2 * bx! - ax! + (draw() % 3) - 1;
      const cy: number = 2 * by! - ay! + (draw() % 3) - 1;
      const exact: bigint =
        BigInt(bx! - ax!) * BigInt(cy - ay!) - BigInt(by! - ay!) * BigInt(cx - ax!);
      const [px, py, qx, qy, rx, ry]: number[] =
        [ax!, ay!, bx!, by!, cx, cy].map((value: number): number => value / 4294967296);
      const sign: number = binary64SumProductsSign([
        [qx!, ry!], [-qx!, py!], [-px!, ry!], [-qy!, rx!], [qy!, px!], [py!, rx!],
      ])!;
      assert.equal(sign, exact > 0n ? 1 : exact < 0n ? -1 : 0);
      signs.add(sign);
    }
    assert.equal(signs.size, 3);
  });

  test("short-circuits zero factors in exact fallback without reading suffix entries", () => {
    let suffixReads: number = 0;
    const makeZeroTerm = (tailLen: number): readonly number[] => {
      const arr: number[] = [0];
      for (let i: number = 1; i <= tailLen; ++i) {
        Object.defineProperty(arr, i, {
          get(): number {
            ++suffixReads;
            return 1.25;
          },
          enumerable: true,
        });
      }
      return arr;
    };
    // Force exactSign fallback via cancelling 1e16 + 1 - 1e16 alongside a zero-headed term.
    const sign = binary64SumProductsSign([[1e16], [1], [-1e16], makeZeroTerm(16)]);
    assert.equal(sign, 1);
    assert.equal(suffixReads, 0);

    // Positive control: nonzero leading factor reads all 16 suffix entries in both the fast filter and exact fallback (32 reads).
    let nonzeroReads: number = 0;
    const nonzeroTerm: number[] = [1];
    for (let i: number = 1; i <= 16; ++i) {
      Object.defineProperty(nonzeroTerm, i, {
        get(): number {
          ++nonzeroReads;
          return 1;
        },
        enumerable: true,
      });
    }
    assert.equal(binary64SumProductsSign([[1e16], [-1e16], nonzeroTerm]), 1);
    assert.equal(nonzeroReads, 32);
  });
});
