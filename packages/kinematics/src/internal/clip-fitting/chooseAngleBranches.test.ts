import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { watchHost } from "../test/watchHost";
import { chooseAngleBranches } from "./chooseAngleBranches";
import { listFullTurns } from "./listFullTurns";

test.each([16, 32])("angle branch history bounds one-sided winding work at %i frames", (count) => {
  const costs = [1, -1].map((sign) => {
    let solves = 0;
    const work = watchHost(Math, "round", () => watchHost(Map.prototype, "set", () =>
      Array.from(chooseAngleBranches({
        count, start: [0], winds: [true],
        ranges: [sign > 0 ? { least: -10000, most: Infinity } : { least: -Infinity, most: 10000 }],
        solve: (i) => {
          ++solves;
          return [-i, 180 - i].map((a) => ({ angles: [sign * a], open: [false] }));
        },
      }))));
    assert.deepEqual(work.value.value, Array.from({ length: count }, (_, i) => [i ? -sign * i : 0]));
    return { solves, transitions: work.calls.length, rows: work.value.calls.length };
  });
  assert.ok(costs.every(({ solves, transitions, rows }) =>
    solves === count && transitions <= 4 * count && rows <= 4 * count), JSON.stringify(costs));
});

test("angle branch history distinguishes the one-sided nearest rule from all bounded lifts", () => {
  for (const sign of [1, -1]) {
    const choose = (limit: number) => Array.from(chooseAngleBranches({
      count: 2, start: [0], winds: [true],
      ranges: [sign > 0 ? { least: 0, most: limit } : { least: -limit, most: 0 }],
      solve: (i) => [{ angles: [i ? -10 * sign : 0], open: [false] }],
    }));
    // A single bound admits just the nearest feasible copy per predecessor.
    // A second bound admits both initial copies, and 360 avoids a jump.
    assert.deepEqual(choose(Infinity), [[0], [350 * sign]]);
    const lifts = [0, 360].map((a) => [a * sign, 350 * sign]);
    const shortest = lifts.filter(([a, b]) => Math.abs(a! - b!) <= 90);
    assert.equal(shortest.length, 1);
    assert.deepEqual(choose(360), shortest[0]!.map((a) => [a]));
  }
});

test("angle branch history matches every one-sided nearest sequence through a late jump or limit", () => {
  const drift = Array.from({ length: 6 }, (_, i) => [-i, 180 - i]);
  for (const sign of [1, -1]) {
    for (const rows of [drift, [...drift, [0], [150]], [[0, 350], [10], [-10]], [...drift, [90]]]) {
      const limit = rows.length === 3 ? 0 : -1000;
      const range = sign > 0 ? { least: limit, most: Infinity } : { least: -Infinity, most: -limit };
      const chosen = Array.from(chooseAngleBranches({
        count: rows.length, start: [0], ranges: [range], winds: [true],
        solve: (i) => rows[i]!.map((a) => ({ angles: [a * sign], open: [false] })),
      }));
      // Enumerate every solution sequence. Scan full turns independently,
      // breaking equal distances towards the greater angle.
      let best = Infinity;
      const visit = (i: number, before: number, score: number): void => {
        if (i === rows.length) {
          best = Math.min(best, score);
          return;
        }
        for (const base of rows[i]!) {
          let next = Infinity;
          for (let k = -10; k <= 10; ++k) {
            const angle = sign * base + 360 * k;
            if (angle >= range.least && angle <= range.most &&
              Math.abs(angle - before) <= Math.abs(next - before)) next = angle;
          }
          const change = Math.abs(next - before);
          visit(i + 1, next, score + change + (i && change > 90 ? 10000 : 0));
        }
      };
      visit(0, 0, 0);
      // All candidates are feasible and at most eight steps of 360 degrees.
      assert.equal(chosen.length, rows.length);
      assert.equal(chosen.reduce((total, row, i) => {
        const delta = Math.abs(row[0]! - (chosen[i - 1]?.[0] ?? 0));
        assert.ok(row[0]! >= range.least && row[0]! <= range.most);
        assert.ok(rows[i]!.some((base) => (row[0]! - sign * base) % 360 === 0));
        return total + delta + (i && delta > 90 ? 10000 : 0);
      }, 0), best);
    }
  }
});

test("angle branch history preserves ties and open coordinates after one-sided drift", () => {
  for (const open of [true, false]) {
    const predecessors = new Set<number>();
    const chosen = Array.from(chooseAngleBranches({
      count: 5, start: [90], winds: [true], ranges: [{ least: -1000, most: Infinity }],
      solve: (i, before) => {
        if (open && i === 4) {
          predecessors.add(before[0]!);
          return [{ angles: before, open: [true] }];
        }
        return [-i, 180 - i].map((a) => ({ angles: [a], open: [false] }));
      },
    }));
    assert.deepEqual(chosen, [[0], [-1], [-2], [-3], [open ? -3 : -4]]);
    if (open) assert.deepEqual([...predecessors].sort((a, b) => a - b), [-3, 177, 357, 537, 717]);
  }
});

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

test.each([16, 32])("jump dominance prunes higher-jump prefixes on two-sided ranges across %i frames without global hooks", (count) => {
  // Two-sided range [-180, 180]: branch 0 stays near 0 (0 jumps), while branch 1 jumps +150 at frame 1
  // and continues smoothly thereafter. Jump dominance prunes branch 1 after frame 1 on the trial pass,
  // halving per-predecessor solution angle expansions compared to retaining both jump floors.
  let angleReads = 0;
  let solves = 0;
  const makeChoice = (angle: number) => {
    const raw = [angle];
    return {
      get angles() {
        ++angleReads;
        return raw;
      },
      open: [false],
    };
  };
  const chosen = Array.from(chooseAngleBranches({
    count,
    start: [0],
    ranges: [{ least: -180, most: 180 }],
    winds: [true],
    solve: (i) => {
      ++solves;
      return i === 0 ? [makeChoice(0)] : [makeChoice(i), makeChoice(150 + i)];
    },
  }));
  assert.equal(solves, count);
  assert.deepEqual(chosen, Array.from({ length: count }, (_, i) => [i]));
  // Frame 0: 1 predecessor * 1 choice (1 read). Frames 1..count-1 with jump-1 pruned after frame 1:
  // 1 predecessor * 2 choices each -> 2 * count - 1 reads total.
  // Without two-sided jump pruning, frames 2..count-1 keep 2 predecessors * 2 choices -> 4 * count - 5 reads.
  assert.equal(
    angleReads,
    2 * count - 1,
    `expected exact ${2 * count - 1} solution expansions with two-sided jump pruning, got ${angleReads}`,
  );

  // Positive control (rollback): when the 0-jump branch hits an unavoidable jump at the final frame
  // while the earlier jump-1 branch has smaller total change, trial rolls back and reuses closed solves
  // (still exactly `count` solves) while matching the exact exhaustive optimum.
  let rollbackSolves = 0;
  const rollback = Array.from(chooseAngleBranches({
    count: 6,
    start: [0],
    ranges: [{ least: -180, most: 180 }],
    winds: [true],
    solve: (i) => {
      ++rollbackSolves;
      if (i === 0) return [{ angles: [0], open: [false] }];
      if (i < 5) return [{ angles: [0], open: [false] }, { angles: [120], open: [false] }];
      return [{ angles: [120], open: [false] }];
    },
  }));
  assert.equal(rollbackSolves, 6);
  // Both sequences incur 1 jump and total change 120 (0->0..->120 vs 0->120->120..->120); first-encounter order keeps branch 0.
  assert.deepEqual(rollback, [[0], [0], [0], [0], [0], [120]]);
});

/** A recording of one coordinate. `null` is a second that leaves it open. */
type Rows = readonly (readonly number[] | null)[];

/** Jumps, degrees outside and the whole change of a sequence that is given with its start. */
type Cost = readonly [number, number, number];

/** Add one step to the sums of a sequence. */
function addStep(
  [jumps, outside, change]: Cost, before: number, angle: number, isFirst: boolean,
  { least, most }: { readonly least: number; readonly most: number },
): Cost {
  const moved = Math.abs(angle - before);
  return [
    jumps + Number(!isFirst && moved > 90),
    outside + Math.max(0, angle - most, least - angle),
    change + moved,
  ];
}

const isLess = (one: Cost, other: Cost): boolean => {
  const at = one.findIndex((value, i) => value !== other[i]);
  return at >= 0 && one[at]! < other[at]!;
};

/** Scan the copies of an angle for the nearest one inside a range, of two equally near ones the greater. */
function nearestCopy(
  base: number, before: number, { least, most }: { readonly least: number; readonly most: number },
): number {
  let found = Infinity;
  // No recording here is long enough to wind farther, at half a turn for each second.
  for (let k = -36; k <= 36; ++k) {
    const angle = base + 360 * k;
    if (angle >= least && angle <= most && Math.abs(angle - before) <= Math.abs(found - before)) found = angle;
  }
  return found;
}

/** Go through every sequence of solutions, each at the copy that is nearest to the angle before. */
function leastCost(
  rows: Rows, range: { readonly least: number; readonly most: number }, winds: boolean, start: number,
): Cost {
  let best: Cost = [Infinity, Infinity, Infinity];
  const visit = (i: number, before: number, cost: Cost): void => {
    if (i === rows.length) {
      if (isLess(cost, best)) best = cost;
      return;
    }
    const row = rows[i]!;
    for (const angle of row === null ? [before] : row.map((base) => winds ? nearestCopy(base, before, range) : base))
      visit(i + 1, angle, addStep(cost, before, angle, i === 0, range));
  };
  visit(0, start, [0, 0, 0]);
  return best;
}

/** Choose for the rows, with the work that it takes. */
function chooseRows(
  rows: Rows, range: { readonly least: number; readonly most: number }, winds: boolean, start: number = 0,
) {
  const solves = rows.map(() => 0);
  const { value, calls } = watchHost(Math, "round", () => Array.from(chooseAngleBranches({
    count: rows.length, start: [start], ranges: [range], winds: [winds],
    solve: (i, before) => {
      solves[i]! += 1;
      return rows[i] === null
        ? [{ angles: before, open: [true] }]
        : rows[i]!.map((angle) => ({ angles: [angle], open: [false] }));
    },
  })));
  const angles = value.map(([angle]) => angle!);
  const cost = angles.reduce<Cost>(
    (sum, angle, i) => addStep(sum, i ? angles[i - 1]! : start, angle, i === 0, range), [0, 0, 0],
  );
  return { angles, cost, solves, windings: calls.length };
}

/** A lower limit, or the same one mirrored above. */
const limitOf = (sign: number, limit: number) => sign > 0
  ? { least: -limit, most: Infinity }
  : { least: -Infinity, most: limit };

test.each([16, 32, 64])("a jump that nothing avoids at the end of %i seconds does not stop the pruning", (count) => {
  const drift = count - 2;
  for (const sign of [1, -1]) {
    const rows = [...Array.from({ length: drift }, (_, i) => [-i, 180 - i]), [0], [150]]
      .map((row) => row.map((angle) => sign * angle));
    // Far from the limit one branch for each solution stays. Near to it a third one can still be lifted.
    // Two solutions behind each branch in one pass, or in the trial and once more behind it.
    for (const [limit, most] of [[1e6, 4 * count], [1000, 10 * count]] as const) {
      const { angles, cost, solves, windings } = chooseRows(rows, limitOf(sign, limit), true);
      // The way along the first solution has its one jump at the end. Any change to the other one adds a jump.
      assert.deepEqual(angles, [...Array.from({ length: drift }, (_, i) => (i ? -sign * i : 0)), 0, sign * 150]);
      assert.deepEqual(cost, [1, 0, 2 * (drift - 1) + 150]);
      assert.deepEqual(solves, rows.map(() => 1));
      assert.ok(windings <= most, `${windings} windings at the limit ${limit}`);
    }
  }
  // Kept to the end, the copies that some way reaches grow by one every second.
  const rows = [...Array.from({ length: drift }, (_, i) => [-i, 180 - i]), [0], [150]];
  let reached = new Set([0]);
  let all = 0;
  for (const row of rows) {
    all += reached.size * row.length;
    reached = new Set([...reached].flatMap((before) => row.map((base) => nearestCopy(base, before, limitOf(1, 1000)))));
  }
  assert.ok(all > 10 * count, `${all} windings of all branches`);
});

test.each([16, 32, 64])("jumps that come again and again over %i seconds are each gone back for one time", (count) => {
  const rows = Array.from({ length: count }, (_, i) => (i % 8 < 6 ? [-(i % 8), 180 - (i % 8)] : [i % 8 === 6 ? 0 : 150]));
  for (const sign of [1, -1]) {
    const turned = rows.map((row) => row.map((angle) => sign * angle));
    const { cost, solves, windings } = chooseRows(turned, limitOf(sign, 1e6), true);
    assert.deepEqual(solves, rows.map(() => 1));
    assert.ok(windings <= 8 * count, `${windings} windings`);
    if (count === 16) assert.deepEqual(cost, leastCost(turned, limitOf(sign, 1e6), true, 0));
  }
});

test.each([16, 32])("branches with a common past publish it although several go on at %i frames", (count) => {
  // Every four seconds the ways above and below meet at 0, from where alone both are reached again.
  // The other solution there is never a way back, once without a jump and once behind one.
  for (const aside of [90, 120]) {
    let peak = 0;
    let solves = 0;
    const result: number[] = [];
    const choices = chooseAngleBranches({
      count, start: [0], ranges: [{ least: -180, most: 180 }], winds: [false],
      solve: (i) => {
        ++solves;
        peak = Math.max(peak, i - result.length);
        return (i % 4 ? [20, -20] : [0, aside]).map((a) => ({ angles: [a], open: [false] }));
      },
    });
    for (const angles of choices) result.push(angles[0]!);
    assert.deepEqual(result, Array.from({ length: count }, (_, i) => (i % 4 ? 20 : 0)));
    assert.equal(solves, count);
    // No second ever has one branch alone, so without the common past all would wait for the end.
    assert.equal(peak, 3);
  }
});

test("an open coordinate behind a late jump sees every branch and decides like all sequences", () => {
  const drift = Array.from({ length: 6 }, (_, i) => [-i, 180 - i]);
  for (const sign of [1, -1]) {
    for (const end of [[[10], [100]], [[170, 350]], [[-90], [180]]]) {
      for (const limit of [1e6, 400, 0]) {
        const rows: Rows = [...drift, [0, 170], [150], null, ...end]
          .map((row) => row && row.map((angle) => sign * angle));
        const range = limitOf(sign, limit);
        const { cost, solves } = chooseRows(rows, range, true);
        assert.deepEqual(cost, leastCost(rows, range, true, 0));
        for (const [i, row] of rows.entries()) if (row) assert.equal(solves[i], 1);
      }
    }
  }
});

test("steps of exactly 90 and 180 degrees decide like all sequences, with and without a limit", () => {
  let seed = 7;
  const draw = (): number => {
    seed = (seed * 16807) % 2147483647;
    return 30 * ((seed % 13) - 6);
  };
  for (let run = 0; run < 40; ++run) {
    const rows = Array.from({ length: 9 }, (_, i) => (i % 4 === 3 ? [draw()] : [draw(), draw()]));
    for (const [range, winds] of [
      [{ least: 0, most: Infinity }, true], [{ least: -Infinity, most: 90 }, true],
      [{ least: -720, most: Infinity }, true], [{ least: -Infinity, most: Infinity }, true],
      [{ least: -60, most: 90 }, false],
    ] as const) {
      const { angles, cost, solves } = chooseRows(rows, range, winds, 30);
      assert.deepEqual(cost, leastCost(rows, range, winds, 30), `${run}: ${angles.join()} of ${JSON.stringify(rows)}`);
      assert.deepEqual(solves, rows.map(() => 1));
    }
  }
});

test("multi-axis one-sided winding dominance matches exhaustive two-axis enumeration", () => {
  // Two winding axes with one-sided bounds [0, Infinity] and [-Infinity, 0], 5 frames.
  const rows: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [
    [[0, 0], [350, -350]],
    [[10, -10], [190, -190]],
    [[20, -20], [200, -200]],
    [[-10, 10], [170, -170]],
    [[0, 0], [180, -180]],
  ];
  const ranges = [{ least: 0, most: Infinity }, { least: -Infinity, most: 0 }] as const;
  let solves = 0;
  const chosen = Array.from(chooseAngleBranches({
    count: rows.length,
    start: [0, 0],
    ranges,
    winds: [true, true],
    solve: (i) => {
      ++solves;
      return rows[i]!.map((angles) => ({ angles, open: [false, false] }));
    },
  }));
  assert.equal(solves, rows.length);

  // Exhaustive independent oracle over all 2^5 sequences with nearest admissible lift per axis.
  let bestJumps = Infinity;
  let bestChange = Infinity;
  const lift = (base: number, before: number, axis: 0 | 1): number => {
    const r = ranges[axis];
    let best = Infinity;
    for (let k = -5; k <= 5; ++k) {
      const candidate = base + 360 * k;
      if (candidate >= r.least && candidate <= r.most &&
        Math.abs(candidate - before) <= Math.abs(best - before))
        best = candidate;
    }
    return best;
  };
  const walk = (i: number, b0: number, b1: number, jumps: number, change: number): void => {
    if (i === rows.length) {
      if (jumps < bestJumps || (jumps === bestJumps && change < bestChange)) {
        bestJumps = jumps;
        bestChange = change;
      }
      return;
    }
    for (const [a0, a1] of rows[i]!) {
      const n0 = lift(a0, b0, 0);
      const n1 = lift(a1, b1, 1);
      const d0 = Math.abs(n0 - b0);
      const d1 = Math.abs(n1 - b1);
      const stepJumps = i === 0 ? 0 : Number(d0 > 90) + Number(d1 > 90);
      walk(i + 1, n0, n1, jumps + stepJumps, change + d0 + d1);
    }
  };
  walk(0, 0, 0, 0, 0);

  let chosenJumps = 0;
  let chosenChange = 0;
  for (let i = 0; i < chosen.length; ++i) {
    const prev = chosen[i - 1] ?? [0, 0];
    const cur = chosen[i]!;
    assert.ok(cur[0]! >= 0 && cur[1]! <= 0);
    const d0 = Math.abs(cur[0]! - prev[0]!);
    const d1 = Math.abs(cur[1]! - prev[1]!);
    if (i > 0) chosenJumps += Number(d0 > 90) + Number(d1 > 90);
    chosenChange += d0 + d1;
  }
  assert.deepEqual([chosenJumps, chosenChange], [bestJumps, bestChange]);
});
