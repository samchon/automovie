import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISpan } from "./ISpan";
import { prepareCorners } from "./prepareCorners";

/** Corners of a flat square, a tenth of a metre apart, 30 by 30 of them. */
const FLAT: Float64Array = Float64Array.from({ length: 2700 }, (_, i) => {
  const corner: number = Math.floor(i / 3);
  return [(corner % 30) / 10, 0, Math.floor(corner / 30) / 10][i % 3]!;
});

/** Corners along a line that rises evenly. */
const LINE: Float64Array = Float64Array.from({ length: 90 }, (_, i) => Math.floor(i / 3));

function list(positions: Float64Array, span: ISpan, reach: number): number[] {
  const corners: number[] = [];
  prepareCorners(positions).within(span, reach, (corner: number, point: IAutoMovieVector3) => {
    assert.deepEqual([point.x, point.y, point.z], [...positions.slice(3 * corner, 3 * corner + 3)]);
    corners.push(corner);
  });
  return corners.sort((a, b) => a - b);
}

test("a box finds the corners in it and within its reach, and asks few others", (): void => {
  // The choice of the cells reads the least x once, and then every corner that is asked reads it.
  const asked = (x: number, span: ISpan, reach: number, expected: readonly number[]): number => {
    let reads: number = 0;
    const least: number[] = [...span.least];
    Object.defineProperty(least, 0, {
      get(): number {
        ++reads;
        return x;
      },
    });
    assert.deepEqual(list(FLAT, { ...span, least }, reach), expected);
    return reads - 1;
  };
  // From 0.95 to 1.25 with the reach, which holds 1, 1.1 and 1.2 along both axes.
  const count: number =
    asked(1, { least: [1, 0, 1], most: [1.2, 1, 1.2] }, 0.05, [310, 311, 312, 340, 341, 342, 370, 371, 372]);
  // Four corners fill a cell, so cells are 0.2 wide and at most three of them stand along each side.
  assert.ok(count >= 9 && count <= 9 * 9, `${count} corners`);
  assert.equal(asked(-1, { least: [-1, -1, -1], most: [9, 1, 9] }, 0, Array.from({ length: 900 }, (_, i) => i)), 900);
});

test("a box beyond the surface finds none, and one around it finds all", (): void => {
  assert.deepEqual(list(FLAT, { least: [4, 0, 4], most: [5, 1, 5] }, 0.5), []);
  assert.equal(list(FLAT, { least: [-1, -1, -1], most: [9, 1, 9] }, 0).length, 900);
  assert.deepEqual(list(LINE, { least: [3, 3, 3], most: [5, 5, 5] }, 0), [3, 4, 5]);
});

test("corners in one place and a surface without corners are found as well", (): void => {
  assert.deepEqual(list(Float64Array.of(1, 2, 3, 1, 2, 3), { least: [1, 2, 3], most: [1, 2, 3] }, 0), [0, 1]);
  assert.deepEqual(list(new Float64Array(0), { least: [-1, -1, -1], most: [1, 1, 1] }, 0), []);
});
