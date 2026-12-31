import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftGrid } from "./ILoftGrid";
import { divideLiftedLoftCells } from "./divideLiftedLoftCells";

/** One cell whose skin turns about by half a round from its first ring to its second. */
const grid = (us: ILoftGrid["us"], strip: number): ILoftGrid => ({
  us, vs: [[1, 0], [2, 0]], strips: [strip], columns: [0],
  positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 3, 1, 0, 3),
  normals: Float64Array.of(0, 0, -1, 0, 0, -1, 0, 0, 1, 0, 0, 1),
  charts: new Float64Array(8),
  at: (r, c) => 2 * (r - strip) + c,
});

test("a cell whose readings rise above the limit gets more parts, and one at the limit stays", () => {
  // Along the edges of length three the normals differ by two, and a sixth of the product is one.
  const cell: ILoftGrid = grid([[4, 0], [5, 0]], 0);
  const parts = { stations: [1, 1, 1, 1, 4, 1], phases: [1, 6, 1] };
  assert.equal(divideLiftedLoftCells(cell, parts, 1), null);
  // The parts grow with the root of the excess, at least by one and at most to twice as many.
  assert.deepEqual(divideLiftedLoftCells(cell, parts, 0.999), { stations: [1, 1, 1, 1, 5, 1], phases: [1, 7, 1] });
  assert.deepEqual(divideLiftedLoftCells(cell, parts, 0.5), { stations: [1, 1, 1, 1, 5, 1], phases: [1, 8, 1] });
  assert.deepEqual(divideLiftedLoftCells(cell, parts, 0.01), { stations: [1, 1, 1, 1, 8, 1], phases: [1, 12, 1] });
  assert.equal(divideLiftedLoftCells(cell, parts, 0), null);
  assert.equal(divideLiftedLoftCells(cell, parts, Infinity), null);
});

test("the strip under a tip divides the interval that ends at the first ring", () => {
  const parts = { stations: [1, 1, 1, 1, 1, 1], phases: [1, 1, 1] };
  // A ring on a sketch closes the interval before it. A ring between two sketches lies in the interval that the strip opens.
  assert.deepEqual(divideLiftedLoftCells(grid([[4, 0]], -1), parts, 0.5)?.stations, [1, 1, 1, 2, 1, 1]);
  assert.deepEqual(divideLiftedLoftCells(grid([[3, 0.5]], -1), parts, 0.5)?.stations, [1, 1, 1, 2, 1, 1]);
});

test("adjacent cells share edge turns only up to the next crease", () => {
  for (const n of [4, 8]) {
    const size: number = (n + 1) ** 2;
    const at = (r: number, c: number): number => r * (n + 1) + c;
    const positions = new Float64Array(3 * size);
    const normals = new Float64Array(3 * size);
    for (let r: number = 0; r <= n; ++r)
      for (let c: number = 0; c <= n; ++c) {
        positions.set([3 * c, 3 * r, 0], 3 * at(r, c));
        normals.set([c % 2 ? -1 : 1, 0, 0], 3 * at(r, c));
      }
    let reads: number = 0;
    const watched: Float64Array = new Proxy(normals, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const samples = Array.from({ length: n + 1 }, (_, i) => [0, i / n] as const);
    const indices = Array.from({ length: n }, (_, i) => i);
    const cells: ILoftGrid = {
      us: samples, vs: samples, strips: indices, columns: indices,
      positions, normals: watched, charts: new Float64Array(2 * size), at,
    };
    const parts = { stations: [n], phases: [n] };
    const measured = { rise: 0 };
    assert.equal(divideLiftedLoftCells(cells, parts, 1, measured), null);
    assert.equal(measured.rise, 1);
    // One diagonal per cell and n + 1 rows of n edges in either direction.
    const limit: number = 6 * (n * n + 2 * n * (n + 1));
    assert.equal(reads, limit);
    reads = 0;
    for (const r of indices) for (const c of indices)
      divideLiftedLoftCells({ ...cells, strips: [r], columns: [c] }, parts, 1);
    assert.ok(reads > limit);
    normals.fill(0);
    normals[3 * at(2, 2)] = -1;
    normals[3 * at(2, 3)] = 1;
    assert.equal(divideLiftedLoftCells({ ...cells, strips: [0, 2], columns: [0, 2] }, parts, 1, measured), null);
    assert.equal(measured.rise, 1);
  }
});

test("a collapsed triangle can refine the grid without widening the surviving face", () => {
  const cell: ILoftGrid = {
    ...grid([[0, 0], [0, 1]], 0),
    positions: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 1, 0, 6, 0, 0),
    normals: Float64Array.of(1, 0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0),
  };
  const measured = { rise: Infinity };
  assert.deepEqual(divideLiftedLoftCells(cell, { stations: [1], phases: [1, 1] }, 1, measured),
    { stations: [2], phases: [1, 1] });
  assert.equal(measured.rise, 0);
});
