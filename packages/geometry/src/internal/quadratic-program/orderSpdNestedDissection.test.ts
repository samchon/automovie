import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orderSpdNestedDissection } from "./orderSpdNestedDissection";

function assertValidPermutation(order: Int32Array, n: number): void {
  assert.equal(order.length, n);
  const seen: Uint8Array = new Uint8Array(n);
  for (let i: number = 0; i < n; ++i) {
    const id: number = order[i]!;
    assert.ok(id >= 0 && id < n && seen[id] === 0, `invalid entry ${id} at ${i}`);
    seen[id] = 1;
  }
}

describe("orderSpdNestedDissection", () => {
  test("produces a valid permutation on a 40x40 2-ring grid", () => {
    const rows: number = 40;
    const cols: number = 40;
    const n: number = rows * cols;
    const eRows: number[] = [];
    const eCols: number[] = [];
    for (let r: number = 0; r < rows; ++r) {
      for (let c: number = 0; c < cols; ++c) {
        const u: number = r * cols + c;
        for (const [dr, dc] of [
          [0, 1],
          [1, 0],
          [1, 1],
          [1, -1],
          [0, 2],
          [2, 0],
        ] as const) {
          const nr: number = r + dr;
          const nc: number = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          eRows.push(u);
          eCols.push(nr * cols + nc);
        }
      }
    }
    const order: Int32Array = orderSpdNestedDissection(
      n,
      Int32Array.from(eRows),
      Int32Array.from(eCols),
      eRows.length,
    );
    assertValidPermutation(order, n);
  });

  test("handles disconnected components, isolated vertices, chains, stars, self-loops, and duplicate edges", () => {
    const n: number = 700;
    const eRows: number[] = [];
    const eCols: number[] = [];
    // Component 1: 300-node 1D chain (with duplicates and self-loops).
    for (let i: number = 0; i < 299; ++i) {
      eRows.push(i, i, i);
      eCols.push(i + 1, i + 1, i);
    }
    // Component 2: 200-node star graph centered at 300.
    for (let i: number = 301; i < 500; ++i) {
      eRows.push(300);
      eCols.push(i);
    }
    // Component 3: 100-node dense 10x10 patch at 500..599.
    for (let r: number = 0; r < 10; ++r) {
      for (let c: number = 0; c < 10; ++c) {
        const u: number = 500 + r * 10 + c;
        if (c + 1 < 10) {
          eRows.push(u);
          eCols.push(u + 1);
        }
        if (r + 1 < 10) {
          eRows.push(u);
          eCols.push(u + 10);
        }
      }
    }
    // Vertices 600..699 are isolated.
    const order: Int32Array = orderSpdNestedDissection(
      n,
      Int32Array.from(eRows),
      Int32Array.from(eCols),
      eRows.length,
    );
    assertValidPermutation(order, n);
  });
});
