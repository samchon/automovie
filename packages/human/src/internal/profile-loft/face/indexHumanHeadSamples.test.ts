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
  // Read both components once in preparation. The query falls
  // inside a cell of this regular lattice. Budget one descent
  // per corner, each with at most the depth of a median split.
  const levels = 32 - Math.clz32(samples.length);
  const bound = 2 * samples.length * (1 + 4 * levels);
  assert.ok(reads <= bound, `${reads} projected coordinates, limit ${bound}`);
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
  // On an exact tie the first input gives the absolute lower
  // bound on both distance and index. One path reaches it.
  assert.ok(reads <= 2 * (32 - Math.clz32(length)), String(reads));
});

test.each([64, 128])("Index head samples once and reuse the last inverse at a fixed target — a net of %i folded samples reads both coordinates once when preparing the splits", (count) => {
  const points = Array.from({ length: count }, (_, i): AutoMovieVector3Tuple =>
    [i, (i * 23) % 17, (i * 13) % 11]);
  let reads = 0;
  const index = indexHumanHeadSamples(points.map((point) => new Proxy(point, {
    get: (own, key) => {
      if (key === "1" || key === "2") ++reads;
      return Reflect.get(own, key);
    },
  })), 1, 2);
  const cost = reads;
  for (const [, x, y] of points) {
    const distance = ([, a, b]: AutoMovieVector3Tuple) => {
      const dx = a - x - 0.5;
      const dy = b - y + 0.5;
      return dx * dx + dy * dy;
    };
    const expected = points.reduce((best, p) => distance(p) < distance(best) ? p : best);
    assert.equal(index(x + 0.5, y - 0.5), expected[0]);
  }
  assert.ok(cost <= 2 * count, String(cost));
});
