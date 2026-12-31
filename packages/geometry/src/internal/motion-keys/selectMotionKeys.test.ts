import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMotionKey } from "./IMotionKey";
import { chooseMotionKeys } from "./chooseMotionKeys";
import { selectMotionKeys } from "./selectMotionKeys";

/** Select keys for a value of one pose number, and list the solved poses. */
function select(
  poses: readonly number[],
  valueOf: (pose: number) => number,
  tolerance: number,
  bound?: (from: number, to: number) => number,
  signals?: readonly Float64Array[],
): { keys: IMotionKey<number>[]; solved: number[] } {
  const solved: number[] = [];
  const keys = selectMotionKeys(
    poses.map((one: number): Float64Array => Float64Array.of(one)),
    (pose: number): number => {
      solved.push(pose);
      return valueOf(between(poses, pose));
    },
    (from, to, share, value): number =>
      Math.abs(value - from - share * (to - from)),
    tolerance,
    signals,
    bound,
  );
  return { keys, solved };
}

/** The pose number at a whole pose or at a fraction of the way to the next. */
function between(poses: readonly number[], at: number): number {
  const from: number = Math.floor(at);
  return poses[from]! + (at - from) * (poses[Math.ceil(at)]! - poses[from]!);
}

/** The largest miss of the lines between keys, at sixteen instants a pose. */
function stray(
  poses: readonly number[],
  valueOf: (pose: number) => number,
  keys: readonly { pose: number; value: number }[],
): number {
  let most: number = 0;
  for (let i: number = 0; i <= 16 * (poses.length - 1); ++i) {
    const at: number = i / 16;
    const next: number = Math.max(1, keys.findIndex(({ pose }): boolean => pose >= at));
    const from = keys[next - 1]!;
    const to = keys[next]!;
    const line: number =
      from.value + ((at - from.pose) / (to.pose - from.pose)) * (to.value - from.value);
    most = Math.max(most, Math.abs(line - valueOf(between(poses, at))));
  }
  return most;
}

function range(count: number, of: (i: number) => number): number[] {
  return Array.from({ length: count }, (_: unknown, i: number): number => of(i));
}

describe("selectMotionKeys", (): void => {
  test("solves a held pose at its ends alone", (): void => {
    const { keys, solved } = select(range(400, (): number => 3), Math.exp, 0.01);
    assert.deepEqual(solved, [0, 399]);
    assert.deepEqual(keys.map(({ pose }): number => pose), [0, 399]);
  });

  test("a single pose is one key", (): void => {
    assert.deepEqual(select([2], Math.sqrt, 0).keys, [{ pose: 0, value: Math.sqrt(2), certified: true }]);
  });

  test("keeps the turn of a motion that returns", (): void => {
    const poses: number[] = range(101, (i: number): number => (i < 30 ? i : (30 * (100 - i)) / 70));
    const { keys } = select(poses, (x: number): number => 2 * x, 1e-9);
    assert.deepEqual(keys.map(({ pose }): number => pose), [0, 30, 100]);
  });

  test("the lines between the keys stay within the tolerance of the value", (): void => {
    const poses: number[] = range(1201, (i: number): number => 2 * Math.sin(i / 160));
    const valueOf = (x: number): number => Math.max(0, x - 1) ** 2;
    const { keys, solved } = select(poses, valueOf, 0.02);
    assert.ok(solved.length < poses.length / 4, `${solved.length} solves`);
    const most: number = stray(poses, valueOf, keys);
    assert.ok(most <= 0.02, `${most}`);
  });

  test("follows a contact that closes and opens beside a quarter", (): void => {
    const poses: number[] = range(41, (i: number): number => i);
    const pressed = (x: number): number => Math.max(0, 6 - Math.abs(x - 14));
    const { keys } = select(poses, pressed, 1);
    assert.ok(stray(poses, pressed, keys) <= 1);
  });

  test("solves between two poses where the value bends there", (): void => {
    const poses: number[] = range(9, (i: number): number => i);
    const bent = (x: number): number => Math.max(0, 10 * (x - 4.4));
    const { keys, solved } = select(poses, bent, 1);
    assert.ok(solved.some((pose: number): boolean => !Number.isInteger(pose)));
    assert.ok(stray(poses, bent, keys) <= 1);
  });

  test.each([0, 0.05])(
    "follows a rise past a solved pose that falls back to %s above it at the next",
    (end: number): void => {
      const poses: number[] = range(33, (i: number): number => i);
      // The value peaks at 19.5, between the solved poses 16 and 20 whose values hardly differ.
      const rebound = (x: number): number =>
        x < 19.5
          ? 0.475 * (x - 16)
          : x < 20
            ? end + 2 * (20 - x) * (1.6625 - end)
            : end + (0.01 + end / 5) * (x - 20);
      const { keys } = select(poses, rebound, 1);
      const most: number = stray(poses, rebound, keys);
      assert.ok(most <= 1, `${most}`);
    },
  );

  test("follows a turn inside the last pose step", (): void => {
    const poses: number[] = range(9, (i: number): number => i);
    const turned = (x: number): number => (x < 7.75 ? 1.9 * (x - 7) : 5.7 * (8 - x));
    const { keys } = select(poses, turned, 1);
    const most: number = stray(poses, turned, keys);
    assert.ok(most <= 1, `${most}`);
  });

  describe("with a value that returns to its line at every first look", (): void => {
    const poses: number[] = range(513, (i: number): number => i);
    const wave = (x: number): number => 3 * Math.sin((Math.PI * x) / 64);
    /** An eighth of the greatest second derivative times the squared width, with its rounding. */
    const bound = (from: number, to: number): number =>
      (3 * (Math.PI / 64) ** 2 * (to - from) ** 2) / 8 + 1e-12;

    test("certifies no line without a bound", (): void => {
      const { keys } = select(poses, wave, 0.5);
      assert.ok(keys.slice(1).every(({ certified }): boolean => !certified));
    });

    test("meets the tolerance and certifies every line with a bound, without solving every pose", (): void => {
      const { keys, solved } = select(poses, wave, 0.5, bound);
      assert.ok(keys.every(({ certified }): boolean => certified));
      const most: number = stray(poses, wave, keys);
      assert.ok(most <= 0.5, `${most}`);
      assert.ok(solved.length < poses.length / 2, `${solved.length} solves`);
    });

    test("an infinite bound changes neither the solves nor the keys", (): void => {
      assert.deepEqual(select(poses, wave, 0.5, (): number => Infinity), select(poses, wave, 0.5));
    });
  });

  test("a finite bound that never suffices stops at the pose step and certifies nothing", (): void => {
    const { keys, solved } = select(range(65, (i: number): number => i), (x: number): number => x, 0.5, (): number => 1e9);
    assert.equal(solved.length, 65);
    assert.deepEqual(keys, [
      { pose: 0, value: 0, certified: true },
      { pose: 64, value: 64, certified: false },
    ]);
  });

  test("proves a moving bow inside one step with no bend visible at its ends", (): void => {
    const bow = (x: number): number => 4 * x * (1 - x);
    // The chord error is 4 (x - a) (b - x), maximal at the midpoint.
    const bound = (a: number, b: number): number => (b - a) ** 2 + 8 * Number.EPSILON;
    for (const divisions of [2, 4, 8, 16]) {
      const tolerance = 1 / (divisions * divisions) + 8 * Number.EPSILON;
      const { keys, solved } = select([0, 1], bow, tolerance, bound);
      assert.ok(keys.every(({ certified }) => certified));
      assert.ok(stray([0, 1], bow, keys) <= tolerance);
      // Any wider chord exceeds the tolerance at its midpoint.
      assert.equal(solved.length, divisions + 1);
      assert.equal(keys.length, divisions + 1);
    }
    const unresolved = select([0, 1], bow, 1 / 1024, bound);
    assert.equal(unresolved.solved.length, 17);
    assert.ok(unresolved.keys.slice(1).every(({ certified }) => !certified));
  });

  test("certifies only the lines that the bound covers", (): void => {
    const { keys } = select(
      range(65, (i: number): number => i),
      (x: number): number => Math.max(0, x - 32),
      1e-9,
      (_: number, to: number): number => (to <= 32 ? 0 : Infinity),
    );
    assert.deepEqual(
      keys.map(({ pose, certified }) => [pose, certified]),
      [[0, true], [32, true], [64, false]],
    );
  });

  test("certifies a held pose only by a bound and solves its ends alone", (): void => {
    for (const [limit, certified] of [[0, true], [1, false]] as const) {
      const { keys, solved } = select(range(65, (): number => 3), Math.exp, 0.01, (): number => limit);
      assert.deepEqual(solved, [0, 64]);
      assert.equal(keys[1]!.certified, certified);
    }
  });

  test("follows no signal where the bound proves the gap", (): void => {
    const poses: number[] = range(65, (i: number): number => i);
    const signals: Float64Array[] = poses.map((i: number): Float64Array => Float64Array.of(i === 5 ? 1 : 0));
    const flat = (): number => 0;
    assert.ok(select(poses, flat, 0.5, undefined, signals).solved.includes(5));
    assert.ok(!select(poses, flat, 0.5, (): number => 0, signals).solved.includes(5));
  });

  test("solves a signalled excursion even when the guiding coordinates are constant", (): void => {
    const guides: Float64Array[] = range(33, () => 0).map(() => new Float64Array(0));
    const value = (at: number): number => Math.max(0, 4 - 4 * Math.abs(at - 5));
    const keys = selectMotionKeys(
      guides, value, (a, b, t, x) => Math.abs(x - a - t * (b - a)), 1,
      guides.map((_, index) => Float64Array.of(value(index))),
    );
    assert.ok(keys.some(({ pose, value }) => pose === 5 && value === 4));
    assert.ok(keys.slice(1).every(({ certified }) => !certified));
    assert.ok(stray(range(guides.length, (i) => i), value, keys) <= 1);
  });

  test("never certifies a sum that rounds down to the tolerance", (): void => {
    // Piecewise linear with a peak at 1. Each unit gap allows a further excursion
    // smaller than half an ulp, which cannot be added to the peak's whole allowance.
    const { keys } = select(
      [0, 1, 2, 3, 4], (x) => Math.max(0, 1 - Math.abs(x - 1)), 1,
      (a, b) => b - a <= 1 ? Number.EPSILON / 4 : 2,
    );
    assert.ok(keys.length > 2 || !keys[1]!.certified);
    assert.ok(keys.length > 2 && keys.every(({ certified }) => certified));
  });

  test("leaves a jump between two keys inside its own pose step and follows both sides exactly", (): void => {
    const poses: number[] = range(9, (i: number): number => i);
    const jump = (x: number): number => (x < 4.4 ? 0 : 3);
    const { keys } = select(poses, jump, 1);
    const open: number = keys.findIndex(({ value }): boolean => value === 3);
    const [before, after] = [keys[open - 1]!, keys[open]!];
    // No line crosses a jump of three within one, so only the gap that holds it may miss.
    assert.ok(before.pose < 4.4 && after.pose >= 4.4, `${before.pose} to ${after.pose}`);
    assert.ok(after.pose - before.pose < 1, `${before.pose} to ${after.pose}`);
    for (const [i, { pose, value }] of keys.entries()) assert.equal(value, i < open ? 0 : 3, `key at ${pose}`);
  });

  test("chooseMotionKeys caches span farthest-pose scans across ahead prefetches", (): void => {
    const raw: number[] = range(129, (i: number): number => 2 * Math.sin(i / 20));
    const backing: Float64Array[] = raw.map((one: number): Float64Array => Float64Array.of(one));
    let poseReads: number = 0;
    const tracked: Float64Array[] = [];
    for (let i: number = 0; i < backing.length; ++i) {
      const entry: Float64Array = backing[i]!;
      Object.defineProperty(tracked, i, {
        enumerable: true,
        get(): Float64Array {
          ++poseReads;
          return entry;
        },
      });
    }
    const valueOf = (x: number): number => Math.max(0, x - 0.5) * Math.max(0, x - 0.5);
    const miss = (from: number, to: number, share: number, value: number): number =>
      Math.abs(value - from - share * (to - from));
    const keys: { pose: number; value: number }[] = [];
    const gen = chooseMotionKeys(tracked, miss, 0.02, (key) => keys.push(key));
    let step = gen.next();
    while (step.done !== true) {
      // Mirror solveMotionKeys prefetch: consume up to 16 ahead candidates per yielded ask.
      let seen: number = 0;
      for (const _candidate of step.value.ahead()) {
        if (++seen >= 16) break;
      }
      step = gen.next(valueOf(between(raw, step.value.pose)));
    }
    const reference = select(raw, valueOf, 0.02).keys;
    assert.deepEqual(keys, reference);
    // Old ahead() re-ran farthest() twice per open span on every yielded ask (> 4,000 reads);
    // caching firstLooks on each open span keeps total pose reads under 1,200.
    assert.ok(poseReads <= 1200, `expected <= 1200 poses[i] reads, got ${poseReads}`);
  });
});
