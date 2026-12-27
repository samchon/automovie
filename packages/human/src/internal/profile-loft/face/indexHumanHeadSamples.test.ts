import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { indexHumanHeadSamples } from "./indexHumanHeadSamples";

test("folds and ties on either side of a split preserve the first sample", (): void => {
  const find = indexHumanHeadSamples([[1, 0, 5], [-1, 0, 0], [0, 30, 1], [1, 0, 7], [-1, 0, 2]], 0, 1);
  assert.equal(find(0, 0), 0);
  assert.equal(find(1, 0), 0);
  assert.equal(find(-15, 1), 1);
  assert.equal(find(0, 35), 2);
});

test.each([[40, 23], [29, 27]] as const)("a %i by %i net avoids a full scan even counting preparation", (rows, columns): void => {
  const samples: AutoMovieVector3Tuple[] = Array.from({ length: rows * columns }, (_, i) => {
    const row: number = Math.floor(i / columns);
    const column: number = i % columns;
    return [i, row + 0.2 * column, column - 0.1 * row];
  });
  let reads: number = 0;
  const observed: AutoMovieVector3Tuple[] = samples.map((sample) => new Proxy(sample, {
    get: (point, key) => {
      if (key === "1" || key === "2") ++reads;
      return Reflect.get(point, key);
    },
  }));
  const find = indexHumanHeadSamples(observed, 1, 2);
  for (const [, y, z] of samples) {
    const distance = ([, a, b]: AutoMovieVector3Tuple): number => {
      const dy: number = a - (y + 0.5);
      const dz: number = b - (z - 0.45);
      return dy * dy + dz * dz;
    };
    const expected = samples.reduce((best, now) => distance(now) < distance(best) ? now : best);
    assert.equal(find(y + 0.5, z - 0.45), expected[0]);
  }
  assert.ok(reads < 2 * samples.length * samples.length, `${reads} projected coordinates`);
});

test.each([32, 64])("the first of %i coincident projections wins even when both subtrees touch", (length): void => {
  let reads: number = 0;
  const samples = Array.from({ length }, (_, i): AutoMovieVector3Tuple => new Proxy([i, 7, 5] as AutoMovieVector3Tuple, {
    get: (point, key) => {
      if (key === "1" || key === "2") ++reads;
      return Reflect.get(point, key);
    },
  }));
  const find = indexHumanHeadSamples(samples, 1, 2);
  reads = 0;
  assert.equal(find(7, 5), 0);
  assert.equal(reads, 2 * length);
});
