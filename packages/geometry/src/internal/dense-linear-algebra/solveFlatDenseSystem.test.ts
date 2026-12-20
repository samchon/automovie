import assert from "node:assert/strict";
import { it } from "vitest";

import { solveDenseSystem } from "./solveDenseSystem";
import { solveFlatDenseSystem } from "./solveFlatDenseSystem";

it("preserves pivot order across panels while reducing trailing matrix writes", (): void => {
  for (const size of [32, 33, 34, 35]) {
    // A cyclic row permutation puts the dominant entries across panel boundaries.
    const rows: number[][] = Array.from({ length: size }, (_, i: number): number[] =>
      Array.from({ length: size }, (_, j: number): number =>
        j === (i + 5) % size ? size : 1 / (1 + i + j)));
    const right: number[] = rows.map((_, i: number): number => i - 1);
    const expected: number[] | null = solveDenseSystem(rows, right);
    assert.ok(expected !== null);
    const data: Float64Array = Float64Array.from(
      rows.flatMap((row: number[], i: number): number[] => [...row, right[i]!]),
    );
    let writes: number = 0;
    const matrix: Float64Array = new Proxy(data, {
      set(target: Float64Array, key: string | symbol, value: number): boolean {
        ++writes;
        return Reflect.set(target, key, value);
      },
    });
    const solution: Float64Array | null = solveFlatDenseSystem(matrix, size, size);
    assert.ok(solution !== null);
    for (let i: number = 0; i < size; ++i)
      assert.ok(Object.is(solution[i], expected[i]));
    // Scalar elimination writes k remaining rows of k + 1 entries per pivot.
    const scalar: number = (size - 1) * size * (size + 1) / 3;
    assert.ok(2 * writes < scalar, `${writes} writes vs ${scalar} scalar`);
  }
});
