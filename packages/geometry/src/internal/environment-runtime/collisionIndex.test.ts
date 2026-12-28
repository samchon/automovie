import type { IAutoMovieWorldBounds } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { collisionIndex } from "./collisionIndex";

const AXES = ["x", "y", "z"] as const;

/** Boxes about places of a lattice in a shuffled order, or all about one place. */
const boxes = (count: number, together: boolean): IAutoMovieWorldBounds[] => Array.from({ length: count }, (_, i) => {
  // 29 shares no factor with a count of the test, so every place comes once.
  const j: number = together ? 0 : (29 * i) % count;
  const [x, y, z] = [j % 4, Math.floor(j / 4) % 4, Math.floor(j / 16)];
  const half: number = 0.5 + (i % 3) / 8;
  return { min: { x: x - half, y: y - half, z: z - half }, max: { x: x + half, y: y + half, z: z + half } };
});

test("an index reads each shape once and finds what a plain scan finds, in the order given", (): void => {
  for (const count of [0, 1, 12, 32, 64])
    for (const together of [false, true]) {
      const rows = boxes(count, together);
      let reads: number = 0;
      const shapes = rows.map((bounds, index) => ({ index, get bounds() { ++reads; return bounds; } }));
      const within = collisionIndex(shapes);
      // Ordering the shapes compares their bounds, which needs no second look at a shape.
      assert.equal(reads, count);
      for (const query of [...boxes(64, false), { min: { x: 0, y: 0, z: 0 }, max: { x: 0.5, y: 0.5, z: 0.5 } }]) {
        const plain = rows.flatMap(({ min, max }, i) => AXES.every((k) => min[k] <= query.max[k] && max[k] >= query.min[k]) ? [i] : []);
        assert.deepEqual(within(query).map(({ index }) => index), plain);
      }
      assert.equal(reads, count);
    }
});
