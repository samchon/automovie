import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMeshSectionChain } from "@automovie/interface";

import { encloseSectionChains } from "./encloseSectionChains";

test("work bounds G3 GM6 limits pair reads for sparse joins and separated rings", () => {
  for (const n of [32, 64]) {
    let reads: number = 0;
    function point(x: number, y: number): [number, number] {
      const p: [number, number] = [x, y];
      Object.defineProperty(p, 0, { get(): number { ++reads; return x; } });
      return p;
    }
    const pieces: IAutoMovieMeshSectionChain[] = [];
    const expected: IAutoMovieMeshSectionChain[] = [];
    for (let i: number = 0; i < n; ++i) {
      const x: number = i * 10;
      const a = point(x, 0), b = point(x + 1, 0), c = point(x, 1);
      pieces.push({ points: [a, b], closed: false }, { points: [b, c, a], closed: false });
      expected.push({ points: [[x, 0], [x + 1, 0], [x, 1]], closed: true });
    }
    const result = encloseSectionChains(pieces, 0, 0);
    const visits: number = reads;
    assert.deepEqual(result, { outer: expected, gaps: [], unclosed: 0 });
    assert.ok(visits <= 64 * n, `${visits} endpoint reads for ${n} joins`);
    assert.ok(2 * n * (2 * n - 1) > 64 * n);
    reads = 0;
    const outer = encloseSectionChains(result.outer, 0, 0);
    assert.ok(reads <= 24 * n, `${reads} coordinates for ${n} rings`);
    assert.deepEqual(outer, result);
  }
});

test("work bounds G3 GM6 preserves nearest, tied and reversed joins and enclosed loops", () => {
  const chain = (...points: [number, number][]): IAutoMovieMeshSectionChain =>
    ({ points, closed: false });
  const pieces = [
    chain([0, 0], [4, 0]), chain([5, 0], [5, 4]),
    chain([0, 1], [0, 4], [5, 4]),
    { points: [[1, 1], [2, 1], [1, 2]] as [number, number][], closed: true },
  ];
  const result = encloseSectionChains(pieces, 1, 0);
  assert.deepEqual(result, {
    outer: [{ points: [[0, 0], [4, 0], [5, 0], [5, 4], [0, 4], [0, 1]], closed: true }],
    gaps: ["bridged: 1.000 mm", "bridged: 1.000 mm"],
    unclosed: 0,
  });
  assert.deepEqual(encloseSectionChains(pieces, 1, 0), result);
  assert.deepEqual(encloseSectionChains(pieces, 0.5, 0).gaps, []);
});

test("work bounds G3 GM6 revisits a nearest end after its partner closes", () => {
  const open = (...points: [number, number][]): IAutoMovieMeshSectionChain =>
    ({ points, closed: false });
  const result = encloseSectionChains([
    open([8, 8], [8, 0], [0, 0]), open([0, 0], [8, 8]),
    open([-5, -1], [-1, 0]), open([0, -1], [-5, -3]),
  ], 2, 0);
  assert.deepEqual(result, {
    outer: [
      { points: [[8, 8], [8, 0], [0, 0]], closed: true },
      { points: [[-5, -1], [-1, 0], [0, -1], [-5, -3]], closed: true },
    ],
    gaps: ["bridged: 1.414 mm", "bridged: 2.000 mm"],
    unclosed: 0,
  });

  const box: IAutoMovieMeshSectionChain = {
    points: [[0, 0], [3, 0], [3, 3], [0, 3]], closed: true,
  };
  const inside: IAutoMovieMeshSectionChain = {
    points: [[0, 0], [2, 1], [1, 2]], closed: true,
  };
  const outside: IAutoMovieMeshSectionChain = {
    points: [[0, 0], [-2, -1], [-1, -2]], closed: true,
  };
  assert.deepEqual(encloseSectionChains([box, inside, outside], 0, 0).outer, [box, outside]);
});
