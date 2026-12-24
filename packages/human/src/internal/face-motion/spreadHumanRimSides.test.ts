import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { spreadHumanRimSides } from "./spreadHumanRimSides";

/**
 * A strip of two rows, cut along y = 0 for x under 3 and whole beyond. The
 * lower rim's vertex at x = 1 rises over the upper rim's neighbours.
 */
const WIDTH: number = 6;
function strip(): { positions: number[]; indices: number[]; sides: Int8Array } {
  const positions: number[] = [];
  const indices: number[] = [];
  const at = (x: number, row: number): number => 4 * x + row;
  // Rows: outer upper, upper rim, lower rim, outer lower.
  for (let x: number = 0; x < WIDTH; ++x)
    for (const y of [1, 0, x === 1 ? 0.4 : 0, -1]) positions.push(x, y, 0);
  for (let x: number = 0; x + 1 < WIDTH; ++x)
    for (const row of [0, 2]) {
      const [a, b, c, d] = [at(x, row), at(x + 1, row), at(x, row + 1), at(x + 1, row + 1)];
      indices.push(a, c, b, b, c, d);
    }
  const sides: Int8Array = new Int8Array(4 * WIDTH);
  for (let x: number = 0; x < 3; ++x) {
    sides[at(x, 1)] = 1;
    sides[at(x, 2)] = -1;
  }
  return { positions, indices, sides };
}

/** Each lower rim vertex from x = 3 on is a copy of the upper one. */
const COINCIDENT: Int32Array = Int32Array.from(
  { length: 4 * WIDTH }, (_: unknown, v: number): number => (v % 4 === 2 && v >= 12 ? v - 1 : v),
);

describe("spreadHumanRimSides", (): void => {
  test("names each side of the cut by its own rim, whatever its height", (): void => {
    const { positions, indices, sides } = strip();
    const spread: Int8Array = spreadHumanRimSides(positions, indices, sides, COINCIDENT, () => true);
    for (let x: number = 0; x < 3; ++x) assert.deepEqual([...spread.slice(4 * x, 4 * x + 4)], [1, 1, -1, -1]);
    // Beyond the corner both rims are equally near, so the upper one takes the skin.
    assert.ok(spread.slice(12).every((side) => side === 1));
  });

  test("parts the skin beside a corner that both rims touch", (): void => {
    const { positions, indices, sides } = strip();
    // The first shared vertex is the corner, on the upper rim by convention.
    sides[4 * 3 + 1] = 1;
    const spread: Int8Array = spreadHumanRimSides(positions, indices, sides, COINCIDENT, () => true);
    assert.equal(spread[4 * 3 + 1], 1);
    assert.equal(spread[4 * 3], 1);
    assert.equal(spread[4 * 3 + 3], -1);
  });

  test("stops at the skin beside the mouth", (): void => {
    const { positions, indices, sides } = strip();
    const spread: Int8Array = spreadHumanRimSides(positions, indices, sides, COINCIDENT, (v) => positions[3 * v]! < 4);
    assert.deepEqual([...spread.slice(16)], [0, 0, 0, 0, 0, 0, 0, 0]);
    assert.equal(spread[15], 1);
    assert.equal(spread[11], -1);
  });
});
