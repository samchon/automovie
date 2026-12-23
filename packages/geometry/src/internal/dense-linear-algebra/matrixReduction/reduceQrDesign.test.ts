import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { reduceQrDesign } from "./reduceQrDesign";

describe("reduceQrDesign", () => {
  const budget = { maxEntries: 100, maxWork: 1000 };

  test("keeps the least-squares solution and residual of a line fit", () => {
    // Fit y = a + b x to (0, 0), (1, 1), (2, 1): a = 1/6, b = 1/2, residual² = 1/6.
    const rows: number[][] = [[1, 0], [1, 1], [1, 2]];
    const found = reduceQrDesign(rows, [0, 1, 1], budget);
    const [r0, r1] = found.rows as number[][];
    const b: number = found.right[1]! / r1![1]!;
    const a: number = (found.right[0]! - r0![1]! * b) / r0![0]!;
    assert.ok(Math.abs(a - 1 / 6) <= 1e-14 && Math.abs(b - 0.5) <= 1e-14);
    assert.ok(Math.abs(found.orthogonalResidualNorm - Math.sqrt(1 / 6)) <= 1e-14);
    assert.equal(found.rows[1]![0], 0);
  });

  test("preserves the normal matrix RᵀR = AᵀA", () => {
    const rows: number[][] = [[2, 1], [0, 3], [1, -1], [4, 2]];
    const found = reduceQrDesign(rows, [1, 2, 3, 4], budget);
    for (let i: number = 0; i < 2; i++)
      for (let j: number = 0; j < 2; j++) {
        const ata: number = rows.reduce((s: number, row: number[]) => s + row[i]! * row[j]!, 0);
        const rtr: number = found.rows.reduce((s: number, row: readonly number[]) => s + row[i]! * row[j]!, 0);
        assert.ok(Math.abs(ata - rtr) <= 1e-13, `(${i}, ${j})`);
      }
  });

  test("refuses fewer rows than columns, ragged rows and work beyond the budget", () => {
    assert.throws(() => reduceQrDesign([[1, 2]], [1], budget), { termination: "singular" });
    assert.throws(() => reduceQrDesign([[1, 2], [3]], [1, 2], budget));
    assert.throws(() => reduceQrDesign([[1, 2], [3, 4]], [1, 2], { maxEntries: 100, maxWork: 1 }), { termination: "exhausted" });
  });

  test("reduces a 2000x24 streaming design preserving the normal matrix", () => {
    const rowCount: number = 2000;
    const width: number = 24;
    const rows: number[][] = Array.from({ length: rowCount }, (_: unknown, r: number): number[] =>
      Array.from({ length: width }, (__: unknown, c: number): number =>
        Math.sin((r + 1) * 0.09 + (c + 1) * 0.17),
      ),
    );
    const right: number[] = Array.from({ length: rowCount }, (_: unknown, r: number): number =>
      Math.cos((r + 1) * 0.11),
    );
    const found = reduceQrDesign(rows, right, {
      maxEntries: rowCount * width,
      maxWork: rowCount * width * (width + 1),
    });
    assert.equal(found.rows.length, width);
    assert.equal(found.right.length, width);
    assert.ok(found.orthogonalResidualNorm > 0);
    // Check diagonal entries of R^T R against A^T A.
    for (let c: number = 0; c < width; ++c) {
      let ata: number = 0;
      for (let r: number = 0; r < rowCount; ++r) {
        const v: number = rows[r]![c]!;
        ata += v * v;
      }
      let rtr: number = 0;
      for (let r: number = 0; r <= c; ++r) {
        const v: number = found.rows[r]![c]!;
        rtr += v * v;
      }
      assert.ok(Math.abs(ata - rtr) <= 1e-10 * ata, `col ${c}: ${ata} vs ${rtr}`);
    }
  });
});
