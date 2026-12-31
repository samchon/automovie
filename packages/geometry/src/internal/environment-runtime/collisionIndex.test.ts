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

test("borrows one tree for copied, inserted, removed and restored rows and answers with the current ones", () => {
  type Row = { readonly name: string; readonly bounds: IAutoMovieWorldBounds };
  const far = { min: { x: 50, y: 0, z: 0 }, max: { x: 51, y: 1, z: 1 } };
  const tangent = { min: { x: 51, y: 1, z: 0 }, max: { x: 52, y: 2, z: 1 } };
  const thin = { min: { x: 0.5, y: -1, z: -1 }, max: { x: 0.5, y: 5, z: 5 } };
  const all = { min: { x: -3, y: -3, z: -3 }, max: { x: 60, y: 60, z: 60 } };
  const scan = (rows: readonly Row[], query: IAutoMovieWorldBounds): Row[] => rows.filter(({ bounds }) =>
    AXES.every((k) => bounds.min[k] <= query.max[k] && bounds.max[k] >= query.min[k]));
  for (const n of [12, 13, 32, 64]) for (const dense of [false, true]) {
    const rows: Row[] = boxes(n, dense).map((bounds, i) => ({ name: `row ${i}`, bounds }));
    const moved = rows.map((row, i) => i === 1 ? { ...row, bounds: far } : row);
    const probes = [far, tangent, thin, rows[1]!.bounds, rows[2]!.bounds, all];
    const kept: { readonly read: () => (readonly Row[])[]; readonly found: (readonly Row[])[] }[] = [];
    let lent: collisionIndex.IBase<Row> | undefined;
    for (const version of [
      rows,
      moved,
      [...moved.slice(0, 2), { name: "tangent", bounds: tangent }, ...moved.slice(2)],
      [rows[0]!, ...rows.slice(3)],
      [...rows, { name: "thin", bounds: thin }],
      rows,
    ]) {
      // A rebuilt layout need not share row objects with the previous version.
      const current = structuredClone(version);
      // A version that nobody asked passes on the tree that it was lent.
      const unread = collisionIndex.retained<Row>(() => assert.fail("no question was asked"), lent);
      assert.equal(unread.base(), lent);
      const index = collisionIndex.retained<Row>(() => current, unread.base());
      const read = () => probes.map((probe) => index.within(probe));
      const found = read();
      for (const [i, probe] of probes.entries()) {
        const expected = scan(current, probe);
        assert.deepEqual(found[i], expected);
        for (const [j, row] of expected.entries()) assert.equal(found[i]![j], row);
      }
      if (current.length <= 12) assert.equal(index.base(), undefined);
      else if (lent) assert.equal(index.base(), lent, `${n} rows need no second tree`);
      else assert.ok(index.base());
      lent = index.base();
      kept.push({ read, found });
    }
    if (n > 12) {
      const shifted = rows.map(({ name, bounds: { min, max } }) => ({
        name, bounds: { min: { ...min, x: min.x + 0.25 }, max: { ...max, x: max.x + 0.25 } },
      }));
      const index = collisionIndex.retained<Row>(() => shifted, lent);
      assert.deepEqual(probes.map((probe) => index.within(probe)), probes.map((probe) => scan(shifted, probe)));
      assert.ok(index.base());
      assert.notEqual(index.base(), lent);
    }
    for (const { read, found } of kept) assert.deepEqual(read(), found);
  }
});

test("checks each copied row once and rebuilds at half the rows or beyond one leaf", () => {
  type Row = { readonly index: number; readonly bounds: IAutoMovieWorldBounds };
  const all = { min: { x: -2, y: -2, z: -2 }, max: { x: 60, y: 60, z: 60 } };
  const far = { min: { x: 50, y: 0, z: 0 }, max: { x: 51, y: 1, z: 1 } };
  for (const n of [24, 48]) {
    const rows: Row[] = boxes(n, false).map((bounds, index) => ({ bounds, index }));
    const original = collisionIndex.retained(() => rows);
    assert.deepEqual(original.within(all), rows);
    const base = original.base();
    assert.ok(base);
    const limit = n === 24 ? 11 : 12;
    for (const changed of [limit, limit + 1]) {
      let reads = 0;
      const current = rows.map(({ index, bounds }) => {
        const { min, max } = index < changed ? far : bounds;
        return { index, bounds: { min: { ...min, get x() { ++reads; return min.x; } }, max: { ...max } } };
      });
      const kept: ReturnType<typeof collisionIndex.retained<Row>> =
        collisionIndex.retained<Row>(() => current, base);
      assert.equal(reads, 0);
      const found: readonly Row[] = kept.within(far);
      const whole: readonly Row[] = kept.within(all);
      const work = reads;
      assert.deepEqual(found.map(({ index }) => index), rows.slice(0, changed).map(({ index }) => index));
      assert.deepEqual(whole, current);
      assert.equal(kept.base() === base, changed === limit);
      // Compare every row once, then pack only replacements unless the tree must be rebuilt.
      const bound = n + limit;
      if (changed === limit) assert.ok(work <= bound);
      else assert.ok(work <= n + changed);
      reads = 0;
      const fresh = collisionIndex(current);
      assert.deepEqual(fresh(far), found);
      assert.deepEqual(fresh(all), whole);
      assert.deepEqual(original.within(far), []);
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
