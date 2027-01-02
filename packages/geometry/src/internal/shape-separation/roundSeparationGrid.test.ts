import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { ISphereSeparationGrid } from "./ISphereSeparationGrid";
import { roundSeparationGrid } from "./roundSeparationGrid";

test("a one-unit root correction moves the first support above a binary64 midpoint", () => {
  const m = 1n << 63n;
  const side = 1n << 31n;
  const radius = 2n * m + 1n;
  // sqrt(m*m + m) lies just below m + 1/2. Using m + 1/2 would
  // put the radial x component at exactly 2m, and the translated
  // support halfway between 2 and its successor, rounding down.
  const input: ISphereSeparationGrid = {
    grid: [0n, radius, 0n, 2048n, 0n, 0n, 2048n + m, side, side],
    radius, squared: m * m + m, scale: -63, denominator: 1n,
    direction: [m, side, side],
  };
  const shared = read(input);
  assert.ok(shared.roots <= 1);
  assert.deepEqual(shared.gap, { near: -1 - Number.EPSILON, far: -1, distance: -1 });
  const small = 1 / 4294967296;
  assert.deepEqual(shared.points, [
    1, small, small, 1, 2 + 2 * Number.EPSILON, 2 * small, 2 * small,
    1 + Number.EPSILON, small, small,
  ]);
  // Doubling the direction leaves the unit normal unchanged but
  // forces a separate root for its different squared length.
  const independent = read({ ...input, direction: [2n * m, 2n * side, 2n * side] });
  assert.ok(independent.roots > 1);
  assert.deepEqual(independent.points, shared.points);
  assert.deepEqual(independent.gap, shared.gap);
});

test("witness normalization shares the axial root across shifts 1, 63, 64 and 65", () => {
  for (const [x, denominator] of [[1n << 62n, 1n], [1n, 128n], [1n, 256n], [1n, 512n]] as const) {
    const { roots, points, gap } = read({
      grid: [0n, 0n, 0n, 0n, 0n, 0n, -x, 0n, 0n],
      radius: 0n, squared: x * x, scale: 0, denominator, direction: [-x, 0n, 0n],
    });
    const distance = Number(x) / Number(denominator);
    assert.ok(roots <= 1);
    assert.deepEqual(gap, { near: distance, far: distance, distance });
    assert.deepEqual(points, [-1, 0, 0, 1, 0, 0, 0, -distance, 0, 0]);
  }
});

test("tangent and coincident supports respect the strict cutoff and independent normals", () => {
  const tangent: ISphereSeparationGrid = {
    grid: [0n, 1n, 0n, 0n, 0n, 0n, 1n, 0n, 0n],
    radius: 1n, squared: 1n, scale: 0, denominator: 1n, direction: [1n, 0n, 0n],
  };
  const rejected = read(tangent, -0);
  assert.equal(rejected.roots, 0);
  assert.deepEqual(rejected.points, Array<number>(10).fill(7));
  assert.deepEqual(rejected.gap, { near: 0, far: 0, distance: 0 });
  assert.deepEqual(read(tangent, Number.MIN_VALUE).points, [1, 0, 0, 1, 1, 0, 0, 1, 0, 0]);
  const zero = { ...tangent, grid: Array<bigint>(9).fill(0n), squared: 0n, radius: 0n };
  assert.deepEqual(read({ ...zero, direction: [0n, 3n, 4n] }).points,
    [0, 0.6, 0.8, 1, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(read({ ...zero, direction: [0n, 0n, 0n] }).points,
    [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
});

function read(input: ISphereSeparationGrid, within: number = Infinity) {
  const gap = { near: 7, far: 7, distance: 7 };
  const points = new Float64Array(10).fill(7);
  // Each nontrivial integer square root rounds its initial bit count up once.
  const starts = vi.spyOn(Math, "ceil");
  try {
    roundSeparationGrid(input, gap, within, points);
    return { gap, points: [...points], roots: starts.mock.calls.length };
  } finally {
    starts.mockRestore();
  }
}
