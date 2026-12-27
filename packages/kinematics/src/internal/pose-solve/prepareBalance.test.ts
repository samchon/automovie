import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { factorRows } from "./factorRows";
import { prepareBalance } from "./prepareBalance";

/** Reference dense Cholesky factorization (unsplit) for bit-exact parity verification. */
function referenceDenseFactor(
  matrix: Float64Array,
  size: number,
): { readonly repeats: Uint8Array; readonly solve: (right: Float64Array) => Float64Array } {
  const lower: Float64Array = new Float64Array(size * size);
  const repeats: Uint8Array = new Uint8Array(size);
  for (let row: number = 0; row < size; ++row) {
    for (let col: number = 0; col <= row; ++col) {
      let left: number = matrix[size * row + col]!;
      for (let k: number = 0; k < col; ++k)
        left -= lower[size * row + k]! * lower[size * col + k]!;
      if (col < row) {
        if (repeats[col] === 0)
          lower[size * row + col] = left / lower[size * col + col]!;
      } else if (left > 1e-10 * matrix[size * row + row]!) {
        lower[size * row + row] = Math.sqrt(left);
      } else {
        repeats[row] = 1;
        lower.fill(0, size * row, size * (row + 1));
      }
    }
  }
  const solve = (right: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(size);
    for (let row: number = 0; row < size; ++row) {
      if (repeats[row] === 1) continue;
      let left: number = right[row]!;
      for (let k: number = 0; k < row; ++k) left -= lower[size * row + k]! * out[k]!;
      out[row] = left / lower[size * row + row]!;
    }
    for (let row: number = size - 1; row >= 0; --row) {
      if (repeats[row] === 1) continue;
      let left: number = out[row]!;
      for (let k: number = row + 1; k < size; ++k)
        left -= lower[size * k + row]! * out[k]!;
      out[row] = left / lower[size * row + row]!;
    }
    return out;
  };
  return { repeats, solve };
}

describe("prepareBalance and factorRows block-diagonal splitting guards", (): void => {
  test("16 and 32 independent blocks with 32 and 64 rows match dense Cholesky bit-for-bit including rank deficiency", (): void => {
    for (const blocks of [16, 32]) {
      const blockSize: number = 2;
      const width: number = blocks * 3;
      const rows: Float64Array[] = [];
      const weights: Float64Array = new Float64Array(width);
      const free: Uint8Array = new Uint8Array(width).fill(1);
      for (let u: number = 0; u < width; ++u)
        weights[u] = 1 + ((u * 7) % 5) * 0.25;

      for (let b: number = 0; b < blocks; ++b) {
        const base: number = b * 3;
        const r0: Float64Array = new Float64Array(width);
        r0[base] = 1.5;
        r0[base + 1] = -0.5;
        rows.push(r0);

        const r1: Float64Array = new Float64Array(width);
        if (b % 4 === 0) {
          // Dependent duplicate row to test rank-deficiency detection within a block.
          r1[base] = 3.0;
          r1[base + 1] = -1.0;
        } else {
          r1[base + 1] = 0.75;
          r1[base + 2] = 1.25;
        }
        rows.push(r1);
      }

      const count: number = blocks * blockSize;
      // Assemble reference dense Gram matrix using the same invWeight arithmetic as prepareBalance.
      const invWeights: Float64Array = Float64Array.from(weights, (w, u) =>
        free[u] === 1 ? 1 / w : 0,
      );
      const denseGram: Float64Array = new Float64Array(count * count);
      for (let i: number = 0; i < count; ++i) {
        for (let j: number = 0; j <= i; ++j) {
          let sum: number = 0;
          for (let u: number = 0; u < width; ++u)
            if (free[u] === 1)
              sum += rows[j]![u]! * (rows[i]![u]! * invWeights[u]!);
          denseGram[count * i + j] = sum;
          denseGram[count * j + i] = sum;
        }
      }
      const right: Float64Array = Float64Array.from(
        { length: count },
        (_, i) => ((i * 13) % 11) - 5,
      );

      const ref = referenceDenseFactor(denseGram, count);
      const refLoads: Float64Array = ref.solve(right);

      const splitFactor = factorRows(denseGram, count);
      assert.deepEqual([...splitFactor.repeats], [...ref.repeats]);
      assert.deepEqual([...splitFactor.solve(right)], [...refLoads]);

      const bal = prepareBalance(rows, weights, free);
      assert.deepEqual([...bal.repeats], [...ref.repeats]);
      assert.deepEqual([...bal.load(right)], [...refLoads]);

      const pulled: Float64Array = bal.pull(refLoads);
      for (let u: number = 0; u < width; ++u) {
        let expected: number = 0;
        for (let i: number = 0; i < count; ++i)
          expected += (refLoads[i]! * rows[i]![u]!) / weights[u]!;
        assert.ok(Math.abs(pulled[u]! - expected) <= 1e-12);
      }
    }
  });

  test("coupled control across all blocks matches dense Cholesky bit-for-bit", (): void => {
    const count: number = 32;
    const width: number = 33;
    const weights: Float64Array = new Float64Array(width).fill(1);
    const free: Uint8Array = new Uint8Array(width).fill(1);
    const rows: Float64Array[] = [];
    for (let i: number = 0; i < count; ++i) {
      const r: Float64Array = new Float64Array(width);
      r[i] = 1;
      r[i + 1] = 0.5;
      rows.push(r);
    }
    const denseGram: Float64Array = new Float64Array(count * count);
    for (let i: number = 0; i < count; ++i) {
      for (let j: number = 0; j <= i; ++j) {
        let sum: number = 0;
        for (let u: number = 0; u < width; ++u) sum += rows[i]![u]! * rows[j]![u]!;
        denseGram[count * i + j] = sum;
        denseGram[count * j + i] = sum;
      }
    }
    const right: Float64Array = Float64Array.from({ length: count }, (_, i) => i + 1);
    const ref = referenceDenseFactor(denseGram, count);
    const bal = prepareBalance(rows, weights, free);
    assert.deepEqual([...bal.repeats], [...ref.repeats]);
    assert.deepEqual([...bal.load(right)], [...ref.solve(right)]);
  });
});
