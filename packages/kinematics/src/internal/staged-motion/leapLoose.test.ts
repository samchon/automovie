import type { IAutoMovieStagedLoose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { leapLoose } from "./leapLoose";

test("a linked loose point takes only the greater jump across a shared endpoint", () => {
  const blocks = [0, 1].map((start): IAutoMovieStagedLoose => ({
    part: 0, interval: { start, end: start + 1 }, step: 1, points: 1, link: 0, error: 0, depth: null,
    places: Float32Array.of(start + 1, 0, 0, start + 1, 0, 0), speeds: new Float32Array(6),
  }));
  const changes = [Float64Array.of(1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)];
  const jumps = [1.5, 0.5, 1].map((second) => ({ second, changes }));
  // The enclosing box rounds each extent out by 2^-40. The three
  // changes visit x = 2, 1 and max(1, 2), in that order.
  assert.equal(leapLoose(blocks, jumps, { start: 0, end: 2 }, 10), 5 * (1 + 2 ** -40));
});

test("loose jumps and block successors read each part a bounded number of times", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const blocks = Array.from({ length: count }, (_, part) => [0, 1].map((start): IAutoMovieStagedLoose => ({
      get part() { ++reads; return part; },
      interval: { start, end: start + 1 }, step: 1, points: 1, link: -1, error: 0, depth: null,
      places: Float32Array.of(0, 0, 0, start, 0, 0), speeds: Float32Array.of(start, 0, 0, start, 0, 0),
    }))).flat().reverse();
    const jumps = Array.from({ length: count }, (_, i) => ({ second: i / count, changes: [] }));
    assert.equal(leapLoose(blocks, jumps, { start: 0, end: 2 }, 10), 1);
    assert.ok(reads <= 8 * count, String(reads));
  }
});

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
