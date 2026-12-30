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

test("reads each bound coordinate once across split thresholds, moves and reinsertion", () => {
  for (const count of [12, 13, 24, 25, 26, 48, 49, 52, 256, 257, 514]) {
    for (const together of [false, true]) {
      const rows = boxes(count, together);
      const moved = { min: { x: 50, y: 0, z: 0 }, max: { x: 51, y: 1, z: 1 } };
      const probes = [rows[0]!, rows[count - 1]!, moved];
      let reads: number = 0;
      function watched(point: IAutoMovieWorldBounds["min"]) {
        return {
          get x() { ++reads; return point.x; },
          get y() { ++reads; return point.y; },
          get z() { ++reads; return point.z; },
        };
      }
      for (const current of [rows, [moved, ...rows.slice(1)], rows.slice(1), rows]) {
        reads = 0;
        const query = collisionIndex(current.map(({ min, max }, index) => ({
          index, bounds: { min: watched(min), max: watched(max) },
        })));
        for (const probe of probes) {
          const expected = current.flatMap(({ min, max }, i) =>
            AXES.every((axis) => min[axis] <= probe.max[axis] && max[axis] >= probe.min[axis]) ? [i] : []);
          assert.deepEqual(query(probe).map(({ index }) => index), expected);
        }
        assert.ok(reads <= current.length * 6, `${current.length} boxes required ${reads} coordinate reads`);
      }
    }
  }
});

test("a retained query replaces both moved footprints in order and rebuilds uncertain layouts", () => {
  for (const n of [32, 64]) for (const dense of [false, true]) {
    let reads = 0;
    const make = (bounds: IAutoMovieWorldBounds, index: number) => ({
      index, get bounds() { ++reads; return bounds; },
    });
    const rows = boxes(n, dense);
    const shapes = rows.map(make);
    const initial = collisionIndex.retained(() => shapes);
    const far = { min: { x: 50, y: 0, z: 0 }, max: { x: 51, y: 1, z: 1 } };
    const edge = { min: { x: 51, y: 1, z: 0 }, max: { x: 51, y: 1, z: 1 } };
    const all = { min: { x: -2, y: -2, z: -2 }, max: { x: 60, y: 60, z: 60 } };
    assert.throws(() => initial.within({ min: far.max, max: far.min }), RangeError);
    assert.equal(reads, 0);
    assert.deepEqual(initial.within(all), shapes);
    assert.equal(reads, n);
    const moved = shapes.slice();
    moved[1] = make(far, 1);
    moved[n - 2] = make(edge, n - 2);
    for (const current of [moved, moved.slice().reverse(), moved.slice(1), shapes]) {
      const query = collisionIndex.retained(() => current);
      const probes = [far, edge, rows[1]!, rows[n - 2]!, all];
      reads = 0;
      const found = probes.map((bound) => query.within(bound, initial.base()).map(({ index }) => index));
      const cost = reads;
      reads = 0;
      const fresh = collisionIndex(current);
      assert.ok(reads > 2);
      const plain = probes.map((bound) => current.filter(({ bounds }) =>
        AXES.every((k) => bounds.min[k] <= bound.max[k] && bounds.max[k] >= bound.min[k])).map(({ index }) => index));
      assert.deepEqual(found, plain);
      assert.deepEqual(probes.map((bound) => fresh(bound).map(({ index }) => index)), plain);
      assert.ok(cost <= (current === moved ? 2 : current === shapes ? 0 : current.length));
      assert.deepEqual(initial.within(edge), []);
    }
  }
});

test("handles small counts, infinite bounds, and invalid bounds with exact declaration order", (): void => {
  for (const count of [0, 1, 5, 12, 13, 128]) {
    const rows = boxes(count, false);
    if (count > 2) {
      rows[1] = { min: { x: -Infinity, y: 0, z: -Infinity }, max: { x: Infinity, y: 1, z: Infinity } };
    }
    let reads = 0;
    const shapes = rows.map((bounds, index) => ({ index, get bounds() { ++reads; return bounds; } }));
    const within = collisionIndex(shapes);
    assert.equal(reads, count);
    assert.throws(
      () => within({ min: { x: 2, y: 0, z: 0 }, max: { x: 1, y: 0, z: 0 } }),
      RangeError,
    );
    const queries: IAutoMovieWorldBounds[] = [
      { min: { x: -100, y: -100, z: -100 }, max: { x: -99, y: -99, z: -99 } },
      { min: { x: 0, y: -Infinity, z: 0 }, max: { x: 1.5, y: Infinity, z: 1.5 } },
      { min: { x: 1, y: 0, z: 1 }, max: { x: 3, y: 2, z: 3 } },
    ];
    for (const query of queries) {
      const plain = rows.flatMap(({ min, max }, i) =>
        AXES.every((k) => min[k] <= query.max[k] && max[k] >= query.min[k]) ? [i] : [],
      );
      assert.deepEqual(within(query).map(({ index }) => index), plain);
    }
    assert.equal(reads, count);
  }
});
