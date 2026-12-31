import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { findChanges } from "./findChanges";

test.each([32, 64])("a shifted border compares %i pieces in one pass and preserves coincident slots", (count) => {
  let reads = 0;
  const piece = (start: number, end: number, value: number): IAutoMovieResolvedPieces => ({
    body: 0, holder: -1, place: null, attitude: null, coordinates: [null], still: Float64Array.of(value),
    get interval() {
      ++reads;
      return { start, end };
    },
  });
  const middle = count / 2;
  const parts = Array.from({ length: count }, (_, i) => piece(i, i + 1, i));
  const fresh = parts.slice();
  fresh[middle - 1] = piece(middle - 1, middle + 0.25, middle - 1);
  fresh[middle] = piece(middle + 0.25, middle + 1, middle);
  const moved = { start: middle, end: middle + 0.25 };
  const point = { start: 2, end: 2 };
  const change = findChanges([...parts, piece(2, 2, 0)], fresh, 1);
  assert.deepEqual(change, [{ root: [point], coordinates: [[moved, point]] }]);
  assert.ok(reads >= count && reads <= 12 * count, String(reads));

  // A longer piece is listed first, although it begins later.
  const first = piece(1, 4, 7);
  const behind = piece(0, 3, 4);
  assert.deepEqual(findChanges([first, behind], [first, piece(0, 2, 4), piece(2, 3, 9)], 1),
    [{ root: [], coordinates: [[{ start: 2, end: 3 }]] }]);
  assert.deepEqual(findChanges([first, behind], [behind, first, piece(5, 5, 8)], 1),
    [{ root: [{ start: 5, end: 5 }], coordinates: [[{ start: 1, end: 3 }, { start: 1, end: 3 }, { start: 5, end: 5 }]] }]);
});
