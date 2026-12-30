import assert from "node:assert/strict";
import type { IAutoMovieRandom, IAutoMovieTimedOccupancy } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryRandom } from "../random/AutoMovieGeometryRandom";
import { AutoMovieGeometryTimedOccupancy } from "./AutoMovieGeometryTimedOccupancy";

describe("AutoMovieGeometryTimedOccupancy.join", (): void => {
  /** An item over [start, end] occupying the box [x0, x1] × [0, 2] × [z0, z1]. */
  function item(
    id: string,
    start: number,
    end: number,
    x0: number,
    x1: number,
    z0: number = 0,
    z1: number = 1,
  ): IAutoMovieTimedOccupancy.IItem {
    return {
      id,
      start,
      end,
      bounds: { min: { x: x0, y: 0, z: z0 }, max: { x: x1, y: 2, z: z1 } },
    };
  }

  /** The answer to items without a fault. */
  function join(items: readonly IAutoMovieTimedOccupancy.IItem[]): IAutoMovieTimedOccupancy.IResult {
    const result = AutoMovieGeometryTimedOccupancy.join(items);
    assert.ok(result.success);
    return result.value;
  }

  /**
   * Every pair, tested one by one, as the ground truth the sweep must equal; the
   * same check Scalable-CCD's `tests/test_broad_phase.cpp` makes against its
   * precomputed overlaps.
   */
  function brute(items: readonly IAutoMovieTimedOccupancy.IItem[]): IAutoMovieTimedOccupancy.IPair[] {
    const pairs: IAutoMovieTimedOccupancy.IPair[] = [];
    for (const [i, a] of items.entries())
      for (const b of items.slice(i + 1)) {
        const meet: boolean =
          a.start <= b.end && b.start <= a.end &&
          (["x", "y", "z"] as const).every(
            (axis): boolean =>
              a.bounds.min[axis] <= b.bounds.max[axis] && b.bounds.min[axis] <= a.bounds.max[axis],
          );
        if (!meet) continue;
        const [low, high] = a.id < b.id ? [a, b] : [b, a];
        pairs.push({
          a: low.id,
          b: high.id,
          start: Math.max(a.start, b.start),
          end: Math.min(a.end, b.end),
        });
      }
    return pairs.sort((x, y): number => (x.a < y.a ? -1 : x.a > y.a ? 1 : x.b < y.b ? -1 : x.b > y.b ? 1 : 0));
  }

  test("pairs a shared path only while both use it, and skips users at disjoint times", (): void => {
    // "a" and "b" cross the same doorway one after the other; "c" overlaps
    // "b" in time but stands across the room; "d" touches "b" at 6 s.
    const items: IAutoMovieTimedOccupancy.IItem[] = [
      item("a", 0, 2, 0, 1),
      item("b", 3, 6, 0, 1),
      item("c", 4, 8, 5, 6),
      item("d", 6, 9, 1, 2),
    ];
    const result: IAutoMovieTimedOccupancy.IResult = join(items);
    assert.deepEqual(result.pairs, [{ a: "b", b: "d", start: 6, end: 6 }]);
    // Sorted by start: a, b, c, d. "a" ends before "b" starts, so it stops at
    // once; "b" reaches "c" and "d"; "c" reaches "d". Three of six pairs are
    // compared.
    assert.deepEqual(result.counts, { tested: 3, skipped: 3 });
    assert.deepEqual(result.pairs, brute(items));
  });

  test("gives the same pairs and counts for any order of the items", (): void => {
    const items: IAutoMovieTimedOccupancy.IItem[] = [
      item("door", 2, 4, 0, 1),
      item("walker", 1, 3, 0.5, 1.5),
      item("lamp", 0, 10, 3, 3.5),
      item("camera", 2, 2, 0, 3),
      item("chair", 5, 10, 0, 1),
    ];
    const forward: IAutoMovieTimedOccupancy.IResult = join(items);
    assert.deepEqual(forward.pairs, brute(items));
    assert.deepEqual(join([...items].reverse()), forward);
    assert.deepEqual(
      join([items[3]!, items[0]!, items[4]!, items[2]!, items[1]!]),
      forward,
    );
  });

  test("equals every pair tested one by one over seeded random rooms", (): void => {
    const random: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom("0123456789abcdef").stream("timed-occupancy");
    let draw: number = 0;
    const next = (): number => random.float(draw++);
    for (let room: number = 0; room < 20; ++room) {
      const items: IAutoMovieTimedOccupancy.IItem[] = Array.from(
        { length: 40 },
        (_, index: number): IAutoMovieTimedOccupancy.IItem => {
          const start: number = Math.floor(next() * 20);
          const x: number = Math.floor(next() * 10);
          const z: number = Math.floor(next() * 10);
          return item(
            `item-${room}-${index}`,
            start,
            start + Math.floor(next() * 4),
            x,
            x + Math.floor(next() * 3),
            z,
            z + Math.floor(next() * 3),
          );
        },
      );
      const result: IAutoMovieTimedOccupancy.IResult = join(items);
      assert.deepEqual(result.pairs, brute(items), `room ${room}`);
      assert.equal(result.counts.tested + result.counts.skipped, (40 * 39) / 2);
      assert.ok(result.counts.tested >= result.pairs.length);
    }
  });

  test("tells and leaves out a repeated id, an inverted interval or an inverted box", (): void => {
    const cases: readonly (readonly [IAutoMovieTimedOccupancy.IItem, string])[] = [
      [item("a", 0, 1, 0, 1), "$input[2].id"],
      [item("c", 2, 1, 0, 1), "$input[2].end"],
      [item("c", 0, 1, 2, 1), "$input[2].bounds.max.x"],
    ];
    for (const [fault, path] of cases) {
      const result = AutoMovieGeometryTimedOccupancy.join([item("a", 0, 1, 0, 1), item("b", 0, 1, 0, 1), fault]);
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => error.path), [path]);
      assert.deepEqual(result.value, { pairs: [{ a: "a", b: "b", start: 0, end: 1 }], counts: { tested: 1, skipped: 0 } });
    }
    // Rejects reversed intervals or bounds without corrupting valid items.
    const reversed = AutoMovieGeometryTimedOccupancy.join([
      item("a", 0, 1, 0, 1),
      item("backwards", 2, 1, 0, 1),
      item("inverted", 0, 1, 2, 1),
      item("b", 0, 1, 0, 1),
    ]);
    assert.ok(!reversed.success);
    assert.deepEqual(
      reversed.errors.map((error) => error.path),
      ["$input[1].end", "$input[2].bounds.max.x"],
    );
    assert.deepEqual(reversed.value, {
      pairs: [{ a: "a", b: "b", start: 0, end: 1 }],
      counts: { tested: 1, skipped: 0 },
    });
    assert.deepEqual(join([]), { pairs: [], counts: { tested: 0, skipped: 0 } });
  });

  test("prunes coexisting disjoint boxes spatially across N and 2N items and preserves edit/undo parity", (): void => {
    for (const n of [32, 64] as const) {
      let boxReads: number = 0;
      const items: IAutoMovieTimedOccupancy.IItem[] = Array.from({ length: n }, (_, i) => {
        const minX: number = 3 * i;
        return {
          id: `b-${String(i).padStart(3, "0")}`,
          start: 0,
          end: 10,
          bounds: {
            min: {
              get x(): number {
                ++boxReads;
                return minX;
              },
              y: 0,
              z: 0,
            },
            max: { x: minX + 1, y: 2, z: 1 },
          },
        };
      });
      const result = join(items);
      assert.deepEqual(result.pairs, []);
      assert.equal(result.counts.tested, (n * (n - 1)) / 2);
      // Spatial sweep reads O(n) bounds instead of O(n^2) all-pairs box checks.
      assert.ok(boxReads <= 10 * n, `n=${n}: boxReads=${boxReads} vs O(n^2)=${(n * (n - 1)) / 2}`);
      assert.ok(10 * n < (n * (n - 1)) / 2);
    }
    const makePair = (x1: number) => [item("a", 0, 5, 0, 1), item("b", 2, 6, x1, x1 + 1)];
    const base = join(makePair(0.5));
    const moved = join(makePair(5));
    assert.equal(base.pairs.length, 1);
    assert.equal(moved.pairs.length, 0);
    assert.deepEqual(join(makePair(0.5)), base);
  });
});
