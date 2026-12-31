import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureChordMiss } from "./measureChordMiss";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

test("measures square to the chord beside it and from the nearer end beyond it", () => {
  for (const size of [1e-6, 1, 1e6]) {
    const place = (x: number, y: number, z: number): IAutoMovieVector3 => at(x * size, y * size, z * size);
    for (const [point, expected] of [
      [place(3, 3, 4), 5],
      [place(10, 0, 0), 0],
      [place(7, 0, 0), 0],
      // Both of these lie on the line through the chord, which passes them by.
      [place(-2, 0, 0), 2],
      [place(13, 0, 0), 3],
      [place(-3, 4, 0), 5],
      [place(22, 3, 4), 13],
    ] as const) {
      const miss: number = measureChordMiss(point, place(0, 0, 0), place(10, 0, 0));
      assert.ok(Math.abs(miss - expected * size) <= 1e-14 * 13 * size, `${miss} instead of ${expected * size}`);
      assert.equal(measureChordMiss(point, place(10, 0, 0), place(0, 0, 0)), miss);
    }
  }
});

test("measures from the place where both ends of a chord fall together", () => {
  assert.equal(measureChordMiss(at(1, 5, 7), at(1, 2, 3), at(1, 2, 3)), 5);
});
