import type { IAutoMovieMotionInterval } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { partAt } from "./partAt";

test("a shared end takes the outer parts on opposite sides, even across a point", (): void => {
  const parts = [[1, 2], [2, 2], [2, 3], [4, 5]].map(([start, end]) => ({
    interval: { start: start!, end: end! },
  }));
  for (const [second, left, right] of [
    [5, 3, 3], [2, 0, 2], [0, -1, -1], [3.5, -1, -1], [1, 0, 0],
    [3, 2, 2], [4, 3, 3], [2, 0, 2], [6, -1, -1],
  ] as const) {
    assert.equal(partAt(parts, second, "left"), parts[left] ?? null);
    assert.equal(partAt(parts, second, "right"), parts[right] ?? null);
  }
  assert.equal(partAt([], 0, "left"), null);
});

test("sampling one timeline does not scan the other intervals", (): void => {
  let probes: number = 0;
  const parts = Array.from({ length: 128 }, (_, start) => {
    const interval = { start, end: start + 1 };
    return {
      get interval(): IAutoMovieMotionInterval {
        ++probes;
        return interval;
      },
    };
  });
  for (const second of [117, 1, 64, 17, 117]) {
    const before: number = probes;
    assert.equal(partAt(parts, second, "right"), parts[second]);
    assert.equal(partAt(parts, second, "left"), parts[second - 1]);
    // At most eight probes to locate each side, then two endpoint checks.
    assert.ok(probes - before <= 20);
  }
});
