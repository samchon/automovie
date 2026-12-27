import assert from "node:assert/strict";
import { test } from "vitest";

import { windLoftOwners } from "./windLoftOwners";

/** Vertices round a tube, and rows along it. */
const ROUND: number = 8;
const ROWS: number = 5;

/** The tube, seen from outside with its rows to the right and its turns upwards. */
const INDICES: Uint32Array = Uint32Array.from(Array.from({ length: (ROWS - 1) * ROUND }, (_, i) => {
  const [row, column]: [number, number] = [Math.floor(i / ROUND), i % ROUND];
  const at = (r: number, c: number): number => r * ROUND + c % ROUND;
  const [a, b, c, d] = [at(row, column), at(row + 1, column), at(row + 1, column + 1), at(row, column + 1)];
  return [a, b, c, a, c, d];
}).flat());
const CHARTS: Float64Array = Float64Array.from({ length: 2 * ROWS * ROUND }, (_, i) => (i % 2 ? (i >> 1) % ROUND / ROUND : Math.floor(i / 2 / ROUND)));

test("both sides of a rim round a tube go round it, against each other", (): void => {
  const winds: Int32Array = windLoftOwners(INDICES, Int32Array.from({ length: ROWS * ROUND }, (_, id) => (id < 2 * ROUND ? 0 : 1)), CHARTS);
  // The first and the last rows lie on no rim.
  assert.deepEqual(Array.from({ length: ROWS }, (_, row) => winds[row * ROUND]), [0, -1, 1, 0, 0]);
});

test("a rim round a patch of a tube goes round nothing", (): void => {
  const patch = (id: number): boolean => [2, 3].includes(Math.floor(id / ROUND)) && id % ROUND < 3;
  assert.ok(windLoftOwners(INDICES, Int32Array.from({ length: ROWS * ROUND }, (_, id) => (patch(id) ? 1 : 0)), CHARTS).every((wind) => wind === 0));
});
