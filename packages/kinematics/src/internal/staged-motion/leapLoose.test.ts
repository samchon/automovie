import type { IAutoMovieStagedLoose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { leapLoose } from "./leapLoose";

test("a loose point changes velocity along three axes only at interior seams", () => {
  const block = (start: number, x: number, y: number, z: number): IAutoMovieStagedLoose => ({
    part: 0, interval: { start, end: start + 1 }, step: 1, points: 1, link: -1, error: 0, depth: null,
    places: Float32Array.of(0, 0, 0, x, y, z),
    speeds: Float32Array.of(x, y, z, x, y, z),
  });
  const pieces = [block(0, 1, 0, 0), block(1, 3, -3, 6), block(2, 3, 0, 2)];
  const jumps = (start: number, end: number) => leapLoose(pieces, [], { start, end }, 10);
  assert.equal(jumps(0, 1), 0);
  assert.equal(jumps(0, 2), 7);
  assert.equal(jumps(1, 3), 5);
  assert.equal(jumps(0, 3), 12);
});
