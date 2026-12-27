import assert from "node:assert/strict";
import { test } from "vitest";

import { activeSets } from "./activeSets";

test("each second and each span between two of them has the statements that hold there", (): void => {
  const during = (start: number, end: number) => ({ start, end });
  const intervals = [during(0, 4), during(2, 4), null, during(2, 2), during(3, 3), during(4, Infinity)];
  // The second and the fifth statement ask for nothing at the second at which they begin.
  const sets = activeSets(intervals, new Set([1, 4]));
  assert.deepEqual(
    sets.map(({ start, end, statements }) => [start, end, ...statements]),
    [
      [0, 0, 0], [0, 2, 0],
      [2, 2, 0, 3], [2, 3, 0, 1],
      [3, 3, 0, 1], [3, 4, 0, 1],
      [4, 4, 0, 1, 5], [4, Infinity, 5],
      [Infinity, Infinity, 5],
    ],
  );
  assert.deepEqual(activeSets([null], new Set()), []);
});
