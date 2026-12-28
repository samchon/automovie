import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { determinantMatrix3 } from "./determinantMatrix3";

describe("determinantMatrix3", () => {
  test("returns a well-conditioned determinant from the filter", () => {
    assert.equal(determinantMatrix3([1, 2, 3, 0, 1, 4, 5, 6, 0]), 1);
  });

  test("resolves a cancelling determinant exactly", () => {
    // Rows (1, 1, 1), (1, 1 + e, 1), (1, 1, 1 + e) have determinant e².
    const e: number = 2 ** -52;
    assert.equal(determinantMatrix3([1, 1, 1, 1, 1 + e, 1, 1, 1, 1 + e]), 2 ** -104);
  });

  test("keeps the orientation of a cancelling determinant under a row swap", () => {
    const delta: number = 2 ** -40;
    // Subtracting the first row from the others leaves two diagonal delta terms.
    const rows: number[] = [1, 1, 1, 1, 1 + delta, 1, 1, 1, 1 + delta];
    assert.ok(Math.abs(determinantMatrix3(rows) - delta ** 2) <= delta ** 2 * 1e-12);
    assert.ok(Math.abs(determinantMatrix3(swapFirstRows(rows)) + delta ** 2) <= delta ** 2 * 1e-12);
  });

  test("returns finite determinants whose factors span the exponent range", () => {
    const product: number = determinantMatrix3([2 ** 800, 0, 0, 0, 2 ** 800, 0, 0, 0, 2 ** -1000]);
    assert.ok(Math.abs(product - 2 ** 600) <= 2 ** 600 * 1e-12);
    // a^2 d - a b c with a = 2^-800, b = 2^300, c = 2^-101, d = 2^1000 is
    // 2^-600 - 2^-601, though a^2 alone underflows to zero.
    const underflow: number[] = [2 ** -800, 0, 2 ** 300, 0, 2 ** -800, 0, 2 ** -101, 0, 2 ** 1000];
    assert.equal(determinantMatrix3(underflow), 2 ** -601);
    assert.equal(determinantMatrix3(swapFirstRows(underflow)), -(2 ** -601));
    assert.throws(() => determinantMatrix3([2 ** -400, 0, 0, 0, 2 ** -400, 0, 0, 0, 2 ** -400]));
  });

  test("returns zero for a singular matrix", () => {
    assert.equal(determinantMatrix3([1, 2, 3, 1, 2, 3, 4, 5, 6]), 0);
    assert.equal(determinantMatrix3([1, 2, 3, 2, 4, 6, 7, 8, 9]), 0);
  });

  test("refuses an incomplete matrix and an unrepresentable determinant", () => {
    assert.throws(() => determinantMatrix3([1, 2, 3]), /complete row-major/);
    assert.throws(
      () => determinantMatrix3([1e200, 0, 0, 0, 1e200, 0, 0, 0, 1e200]),
      /outside binary64 range/,
    );
  });

  test("reads each entry of a well-conditioned 3x3 matrix once on the fast filter path", () => {
    const raw: number[] = [1, 2, 3, 0, 1, 4, 5, 6, 0];
    let reads: number = 0;
    const tracked: number[] = new Proxy(raw, {
      get(target: number[], prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop))) ++reads;
        return Reflect.get(target, prop, receiver);
      },
    });
    assert.equal(determinantMatrix3(tracked), 1);
    assert.equal(reads, 9);
  });
});

function swapFirstRows(flat: readonly number[]): number[] {
  return [...flat.slice(3, 6), ...flat.slice(0, 3), ...flat.slice(6)];
}
