import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { factorRows } from "./factorRows";
import { listYields } from "./listYields";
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
  test("charges sparse products, packed factors and both substitutions at their actual widths", () => {
    const rows = [Float64Array.of(1, 1, 0, 0), Float64Array.of(0, 1, 0, 0)];
    const weights = new Float64Array(4).fill(1);
    const free = new Uint8Array(4).fill(1);
    let operations = 0;
    let bytes = 0;
    let live = 0;
    const observed = prepareBalance(rows, weights, free, undefined, {
      debit(resource, count = 1) {
        if (resource === "operations") operations += count;
        if (resource === "traversed") bytes += count;
      },
      reserve(size) {
        live += size;
        return () => { live -= size; };
      },
    });
    const plain = prepareBalance(rows, weights, free);
    const right = Float64Array.of(3, 1);
    assert.deepEqual(observed.pull(observed.load(right)), plain.pull(plain.load(right)));
    // Three scaled coefficients, one component, 2 + 2 + 1 products for its lower triangle,
    // one product in the factor, one in each substitution and three in the pull.
    assert.equal(operations, 3 + 1 + 5 + 1 + 2 + 3);
    assert.equal(bytes, 3 * 16 + 5 * 20 + 3 * 16 + 3 * 28);
    assert.equal(live, 0);
  });

  for (const width of [32, 64]) {
    test(`only active columns of ${width} freedoms need weights, including when all rates yield`, () => {
      let visits = 0;
      const weights = new Proxy(new Float64Array(width).fill(4), {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key);
        },
      });
      const free = new Uint8Array(width).fill(1);
      const zero = prepareBalance([], weights, free);
      assert.deepEqual(zero.groups, new Int32Array(0));
      assert.deepEqual(zero.repeats, new Uint8Array(0));
      const loads = zero.load(new Float64Array(0));
      assert.equal(loads.length, 0);
      const first = zero.pull(loads);
      first[0] = 1;
      assert.deepEqual(zero.pull(loads), new Float64Array(width));
      const empty = visits;
      const row = new Float64Array(width);
      row[width - 1] = 2;
      assert.deepEqual(listYields([{ gives: true, change: row, rank: 1, statement: 7 }], weights, free), [7]);
      const yielding = visits - empty;
      const balance = prepareBalance([row], weights, free);
      const pull = balance.pull(balance.load(Float64Array.of(6)));
      assert.equal(pull[width - 1], 3);
      assert.deepEqual([empty, yielding, visits - empty - yielding], [0, 0, 1]);
    });
  }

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

  test.each([16, 32])("%i adjacent differences store two diagonals and respect weak row order", (count) => {
    const width = count + 1;
    const weights = new Float64Array(width).fill(1);
    const values = Float64Array.from({ length: width }, (_, i) => (i % 7) + i / 4);
    for (const kind of ["duplicate", "remote", "weak", "fixed", "chain"] as const) {
      const free = new Uint8Array(width).fill(1);
      if (kind === "fixed") free[0] = 0;
      const rows = Array.from({ length: count }, (_, i) => {
        const row = new Float64Array(width);
        const scale = kind === "weak" && i % 2 === 0 ? 1e-6 : 1;
        row[i] = scale;
        row[i + 1] = -scale;
        return row;
      });
      if (kind === "duplicate") rows[count - 1] = rows[count - 2]!.slice();
      if (kind === "remote") rows[count - 1]![0] = 0.25;
      // The alternating weak rows move behind the strong ones, taking
      // row 0 away from row 1 despite an initial bandwidth of one.
      const order = rows.map((_, i) => i);
      if (kind === "weak") order.sort((a, b) => (b % 2) - (a % 2));
      const dot = (a: Float64Array, b: Float64Array) =>
        a.reduce((sum, x, i) => free[i] ? sum + x * b[i]! : sum, 0);
      const right = Float64Array.from(rows, (row) => dot(row, values));
      const dense = referenceDenseFactor(Float64Array.from(order.flatMap((i) =>
        order.map((j) => dot(rows[i]!, rows[j]!)))), count);
      const ordered = dense.solve(Float64Array.from(order, (i) => right[i]!));
      const original = globalThis.Float64Array;
      const sizes: number[] = [];
      let reads = 0;
      const check = () => {
        const answer = prepareBalance(rows, weights, free);
        assert.equal(new Set(answer.groups).size, 1);
        const loads = answer.load(right);
        const pull = answer.pull(loads);
        for (const [index, i] of order.entries()) {
          assert.equal(answer.repeats[i], dense.repeats[index]);
          assert.equal(loads[i], ordered[index]);
          assert.ok(Math.abs(dot(rows[i]!, pull) - right[i]!) < 1e-10);
        }
      };
      if (kind !== "chain") {
        check();
        continue;
      }
      try {
        globalThis.Float64Array = new Proxy(original, {
          construct(target, args) {
            const array = Reflect.construct(target, args) as Float64Array;
            if (array.length <= width) return array;
            sizes.push(array.length);
            return new Proxy(array, {
              get(data, key) {
                if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
                const value = Reflect.get(data, key, data);
                return typeof value === "function" ? value.bind(data) : value;
              },
            });
          },
        });
        check();
      } finally {
        globalThis.Float64Array = original;
      }
      assert.ok(sizes.every((length) => length <= 2 * count) && reads <= 20 * count,
        JSON.stringify({ sizes, reads }));
    }
  });

  test.each([16, 32])("%i independent slides sharing a shift use a scalar solve with full coupled loads", (count) => {
    const width = count + 1;
    const rows = Array.from({ length: count }, (_, i) => {
      const row = new Float64Array(width);
      row[0] = i % 2 === 0 ? 1 : -1;
      row[i + 1] = 1;
      return row;
    });
    const weights = new Float64Array(width).fill(1);
    const free = new Uint8Array(width).fill(1);
    const right = Float64Array.from({ length: count }, (_, i) => i + 1);
    const original = globalThis.Float64Array;
    for (const fixed of [false, true]) {
      free[1] = fixed ? 0 : 1;
      const dense = referenceDenseFactor(Float64Array.from(rows.flatMap((a, i) =>
        rows.map((b, j) => a[0]! * b[0]! + (i === j ? free[i + 1]! : 0)))), count);
      const sizes: number[] = [];
      const run = () => {
        const balance = prepareBalance(rows, weights, free);
        assert.equal(new Set(balance.groups).size, 1);
        assert.deepEqual(balance.repeats, dense.repeats);
        const before = balance.pull(balance.load(right));
        const edited = right.slice();
        edited[0] = edited[0]! + 1;
        const loads = balance.load(edited);
        const expected = dense.solve(edited);
        const after = balance.pull(loads);
        for (let i = 0; i < count; ++i) {
          assert.ok(Math.abs(loads[i]! - expected[i]!) < 1e-10);
          assert.ok(Math.abs(rows[i]![0]! * after[0]! + after[i + 1]! - edited[i]!) < 1e-10);
          if (i > 0) assert.notEqual(before[i + 1], after[i + 1]);
        }
      };
      try {
        globalThis.Float64Array = new Proxy(original, {
          construct(target, args) {
            const result = Reflect.construct(target, args) as Float64Array;
            sizes.push(result.length);
            return result;
          },
        });
        run();
      } finally {
        globalThis.Float64Array = original;
      }
      assert.equal(sizes.some((length) => length >= count * count), fixed);
    }
  });

  test.each([16, 32])("%i curved and yielding rows do not widen the pose", (count) => {
    // Each private slack contributes to one row, even when the pose is fixed.
    const solve: (
      rows: readonly Float64Array[],
      weights: Float64Array,
      free: Uint8Array,
      diagonal: Float64Array,
    ) => ReturnType<typeof prepareBalance> = prepareBalance;
    const width = 3;
    const values = Float64Array.from({ length: count }, (_, i) => i % 5 - 2);
    const weights = Float64Array.of(1, 2, 4);
    const free = Uint8Array.of(1, 0, 1);
    const rows = Array.from({ length: count }, (_, i) =>
      i % 4 === 0 ? Float64Array.of(0, 1, 0) : Float64Array.of(1, -1, i % 3));
    for (const privateCount of [1, count]) {
      const extra = Float64Array.from({ length: privateCount }, (_, i) => i % 2 ? 1e4 : 1);
      const expanded = prepareBalance(
        rows.map((row, i) => {
          const wide = new Float64Array(width + privateCount);
          wide.set(row);
          if (i < privateCount) wide[width + i] = -1;
          return wide;
        }),
        Float64Array.of(...weights, ...extra),
        Uint8Array.of(...free, ...extra.map(() => 1)),
      );
      const diagonal = new Float64Array(count);
      for (const [i, weight] of extra.entries()) diagonal[i] = 1 / weight;
      let scans = 0;
      const narrow = solve(rows.map((row) => new Proxy(row, {
        get(data, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++scans;
          return Reflect.get(data, key, data);
        },
      })), weights, free, diagonal);
      const reference = expanded.load(values);
      const loads = narrow.load(values);
      assert.deepEqual(narrow.groups, expanded.groups);
      assert.deepEqual(narrow.repeats, expanded.repeats);
      assert.deepEqual(loads, reference);
      assert.deepEqual(narrow.pull(loads), expanded.pull(reference).slice(0, width));
      assert.ok(scans <= count * width * 2, JSON.stringify({ count, privateCount, scans }));
    }
  });
});
