import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { reduceQrDesign } from "./reduceQrDesign";
import { reduceQrDesigns } from "./reduceQrDesigns";

describe("reduceQrDesigns", (): void => {
  test("rotates each occupied design cell once for five independent objectives", (): void => {
    for (const n of [8, 16]) {
      let reads: number = 0;
      const rows: number[][] = [];
      for (let r: number = 0; r < n; r++) {
        const row: number[] = new Array<number>(n).fill(0);
        Object.defineProperty(row, r, {
          get(): number {
            reads++;
            return r + 1;
          },
        });
        rows.push(row);
      }
      const rights: number[][] = [1, -1, 2, 3, 0].map((scale: number): number[] =>
        rows.map((_: number[], i: number): number => scale * (i + 1)),
      );
      const result = reduceQrDesigns(rows, rights, {
        maxEntries: n * (n + 5),
        maxWork: n * n * (n + 5),
      });
      assert.equal(reads, n);
      assert.equal(result.transformedCells, n * 6);
      assert.deepEqual(result.rights, rights);
      assert.deepEqual(result.orthogonalResidualNorms, [0, 0, 0, 0, 0]);
    }
  });

  test("retains fill from earlier rows, independent residuals and the full work ceiling", (): void => {
    const rows: number[][] = [[2, 0, 3], [1, 1, 0], [0, 1, 0], [1, -2, 0]];
    const rights: number[][] = [[1, 2, 3, 4], [0, -0, -3, 1]];
    const budget = { maxEntries: 15, maxWork: 60 };
    const batch = reduceQrDesigns(rows, rights, budget);
    let cells: number = 0;
    for (const [i, right] of rights.entries()) {
      const single = reduceQrDesign(rows, right, budget);
      assert.deepEqual(batch.rows, single.rows);
      assert.deepEqual(batch.rights[i], single.right);
      assert.equal(batch.orthogonalResidualNorms[i], single.orthogonalResidualNorm);
      cells += single.transformedCells;
    }
    assert.ok(batch.transformedCells < cells);
    for (const limit of [{ maxWork: 59 }, { maxEntries: 14 }])
      assert.throws(() => reduceQrDesigns(rows, rights, { ...budget, ...limit }), {
        termination: "exhausted",
      });
    assert.throws(() => reduceQrDesigns(rows, [], budget), /right-hand/u);
    assert.throws(() => reduceQrDesigns(rows, [rights[0]!, [0]], budget), /right-hand/u);
  });
});
