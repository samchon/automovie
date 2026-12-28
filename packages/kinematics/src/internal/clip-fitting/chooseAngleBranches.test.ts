import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { watchHost } from "../test/watchHost";
import { chooseAngleBranches } from "./chooseAngleBranches";
import { listFullTurns } from "./listFullTurns";

test("an open axis keeps both windings until the following sample decides", () => {
  const ranges = [{ least: 0, most: 360 }];
  const chosen = Array.from(chooseAngleBranches({
    count: 3, start: [0], ranges, winds: [true],
    solve: (i, before) => [{ angles: [i === 1 ? before[0]! : i === 2 ? -10 : 0], open: [i === 1] }],
  }));
  assert.deepEqual(chosen, [[360], [360], [350]]);
  const reverse = Array.from(chooseAngleBranches({
    count: 3, start: [360], ranges, winds: [true],
    solve: (i, before) => [{ angles: [i === 1 ? before[0]! : i === 2 ? 10 : 0], open: [i === 1] }],
  }));
  assert.deepEqual(reverse, [[0], [0], [10]]);
});

test.each([16, 32])("angle branch history follows the unresolved suffix at %i frames", (count) => {
  const peaks: number[] = [];
  for (const period of [1, 4, Infinity]) {
    let peak = 0;
    let solves = 0;
    const result: number[] = [];
    const fixed = (i: number) => (i + 1) % period === 0;
    const choices = chooseAngleBranches({
      count, start: [0], ranges: [{ least: -180, most: 180 }], winds: [false],
      solve: (i) => {
        ++solves;
        peak = Math.max(peak, i - result.length);
        return (fixed(i) ? [0] : [90, -90]).map((a) => ({ angles: [a], open: [false] }));
      },
    });
    for (const angles of choices) result.push(angles[0]!);
    // The two equally good routes keep their first sign until forced to zero.
    assert.deepEqual(result, Array.from({ length: count }, (_, i) => fixed(i) ? 0 : 90));
    assert.equal(solves, count);
    peaks.push(peak);
  }
  assert.deepEqual(peaks, [0, 3, count - 1]);
});

test.each([16, 32])("angle branch history classifies %i closed solves once and retains only complete choices", (count) => {
  let solves = 0;
  let classes = 0;
  let limits = 0;
  const open = new Proxy([false, false, false], {
    get(target, key, receiver) {
      if (key === "some") ++classes;
      return Reflect.get(target, key, receiver);
    },
  });
  const bound = { get least() { ++limits; return 0; }, most: 360 };
  const work = watchHost(Array.prototype, "flatMap", () =>
    watchHost(Map.prototype, "set", () => Array.from(chooseAngleBranches({
      count, start: [0, 360, 20], ranges: [bound, bound, { least: -30, most: 30 }],
      winds: [true, true, false],
      solve: () => {
        ++solves;
        return [{ angles: [0, 0, 20], open }];
      },
    }))));
  assert.deepEqual(work.value.value, Array.from({ length: count }, () => [0, 360, 20]));
  const rows = new Set<readonly number[]>();
  for (const [, state] of work.value.calls) {
    if (state && typeof state === "object" && "angles" in state && Array.isArray(state.angles))
      rows.add(state.angles);
  }
  const copies = [...rows].reduce((total, row) => total + row.length, 0);
  const cost = { solves, classes, limits, prefixes: work.calls.length, rows: rows.size, copies };
  // Four reachable states per frame, not one row per transition.
  assert.ok(solves === count && classes <= count && limits <= 2 * (1 + 4 * (count - 1)) &&
    !work.calls.length && rows.size <= 4 * count && copies <= 12 * count, JSON.stringify(cost));
  assert.equal(new Set(work.value.value).size, count);
});

test.each([16, 32])("angle branch history keeps a late full-turn limit through %i open coordinates", (count) => {
  const predecessors = new Set<number>();
  const chosen = Array.from(chooseAngleBranches({
    count: count + 2, start: [0, 360],
    ranges: [{ least: 0, most: 360 }, { least: 0, most: 360 }], winds: [true, true],
    solve: (i, before) => {
      if (i === 0) return [{ angles: [0, 0], open: [false, false] }];
      if (i > count) return [{ angles: [-5, 5], open: [false, false] }];
      predecessors.add(before[0]! + 2 * before[1]!);
      return [{ angles: before, open: [true, true] }];
    },
  }));
  assert.deepEqual([...predecessors], [0, 720, 360, 1080]);
  assert.deepEqual(chosen.slice(0, -1), Array.from({ length: count + 1 }, () => [360, 0]));
  assert.deepEqual(chosen.at(-1), [355, 5]);
});

test("a short sequence visits only nearby windings in a wide range", () => {
  const options = listFullTurns(0, { least: 0, most: 360 * 64 }, 360 * 12, 2);
  assert.deepEqual(options.map(({ angle }) => angle), [10, 11, 12, 13, 14].map((turn) => turn * 360));
});

describe("The choice among the solutions of a joint", (): void => {
  let state: number = 41;
  const draw = (from: number, to: number): number => {
    state = (state * 16807) % 2147483647;
    return from + ((to - from) * state) / 2147483647;
  };
  const RANGES = [{ least: -60, most: 90 }, { least: -40, most: 40 }, { least: -120, most: 20 }] as const;
  const START: readonly number[] = [5, 0, -10];

  /** The three sums of a sequence: steps above 90 degrees, degrees outside the ranges, the whole change. */
  const cost = (sequence: readonly (readonly number[])[]): readonly [number, number, number] => {
    let [jumps, outside, change] = [0, 0, 0];
    sequence.forEach((angles, second) => angles.forEach((angle, axis) => {
      const moved: number = Math.abs(angle - (sequence[second - 1] ?? START)[axis]!);
      if (second > 0 && moved > 90) ++jumps;
      outside += Math.max(0, angle - RANGES[axis]!.most, RANGES[axis]!.least - angle);
      change += moved;
    }));
    return [jumps, outside, change];
  };
  const less = (one: ReturnType<typeof cost>, other: ReturnType<typeof cost>): boolean => {
    for (const index of [0, 1, 2] as const) if (Math.abs(one[index] - other[index]) > 1e-9) return one[index] < other[index];
    return false;
  };

  test("it is the best of all 4,096 sequences of twelve seconds", (): void => {
    for (let run: number = 0; run < 6; ++run) {
      const first: number[][] = [[0, 0, 0]];
      while (first.length < 13) first.push(first.at(-1)!.map((angle) => angle + draw(-45, 45)));
      const rows: readonly (readonly [readonly number[], readonly number[]])[] = first.slice(1).map((angles) =>
        [angles, angles.map((angle, axis) => (axis === 1 ? draw(20, 60) - angle : angle + (angle > 0 ? -1 : 1) * draw(60, 180)))]);
      const chosen = Array.from(chooseAngleBranches({
        count: 12, start: START, ranges: RANGES, winds: [false, false, false],
        solve: (second) => rows[second]!.map((angles) => ({ angles, open: [false, false, false] })),
      }));
      assert.equal(chosen.length, rows.length);
      for (const [i, angles] of chosen.entries())
        assert.ok(rows[i]!.some((candidate) => angles.length === candidate.length &&
          candidate.every((angle, axis) => angle === angles[axis])));
      const own: ReturnType<typeof cost> = cost(chosen);
      for (let code: number = 0; code < 4096; ++code)
        assert.ok(!less(cost(rows.map((row, second) => row[(code >> second) & 1]!)), own));
    }
  });

  test("an angle goes on over half a turn where its joint winds, and an open one stays", (): void => {
    const chosen = Array.from(chooseAngleBranches({
      count: 40, start: [0, 7], ranges: [{ least: -Infinity, most: Infinity }, { least: -90, most: 90 }], winds: [true, true],
      solve: (second, before) => [{ angles: [((10 * second + 180) % 360) - 180, before[1]!], open: [false, true] }],
    }));
    assert.equal(chosen.length, 40);
    chosen.forEach(([wound, open], second) => {
      assert.ok(Math.abs(wound! - 10 * second) < 1e-9);
      assert.equal(open, 7);
    });
  });

  test("a way inside the ranges is no reason to jump", (): void => {
    // The one solution leaves its range by 5 degrees, the other one is inside and half a turn away.
    const rows: readonly (readonly number[])[] = [60, 80, 95, 80].map((angle) => [angle]);
    const chosen = Array.from(chooseAngleBranches({
      count: 4, start: [50], ranges: [{ least: -170, most: 90 }], winds: [false],
      solve: (second) => [...(second === 2 ? [[-85]] : []), rows[second]!].map((angles) => ({ angles, open: [false] })),
    }));
    assert.deepEqual(chosen, rows);
  });
});

test("angle branch history distinguishes nearest turns above or below a single limit", () => {
  for (const sign of [1, -1]) {
    const ranges = [sign > 0 ? { least: 0, most: Infinity } : { least: -Infinity, most: 0 }];
    const choices = chooseAngleBranches({
      count: 3, start: [0], ranges, winds: [true],
      solve: (i) => (i ? [i === 1 ? 10 : -10] : [0, 350]).map((v) => ({
        angles: [sign * v], open: [false],
      })),
    });
    assert.deepEqual(Array.from(choices), [[sign * 350], [sign * 370], [sign * 350]]);
  }
});

test.each([16, 32])("angle branch history skips nearest winding searches on %i uniquely bounded turns", (count) => {
  const work = watchHost(Math, "round", () => Array.from(chooseAngleBranches({
    count, start: [0], ranges: [{ least: -20, most: 20 }], winds: [true],
    solve: (i) => [{ angles: [i % 2 ? 350 : -350], open: [false] }],
  })));
  assert.deepEqual(work.value, Array.from({ length: count }, (_, i) => [i % 2 ? -10 : 10]));
  assert.equal(work.calls.length, 0);
});

test("angle branch history skips preparation on an empty recording", () => {
  const range = { get least(): number { return assert.fail("unexpected bound"); }, most: 90 };
  const empty = chooseAngleBranches({
    count: 0, start: [0], ranges: [range], winds: [true], solve: () => assert.fail("unexpected solve"),
  });
  assert.deepEqual(Array.from(empty), []);
});
