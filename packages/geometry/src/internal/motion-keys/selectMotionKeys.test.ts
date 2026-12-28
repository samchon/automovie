import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { chooseMotionKeys } from "./chooseMotionKeys";
import { selectMotionKeys } from "./selectMotionKeys";

/** Select keys for a value of one pose number, and list the solved poses. */
function select(
  poses: readonly number[],
  valueOf: (pose: number) => number,
  tolerance: number,
): { keys: { pose: number; value: number }[]; solved: number[] } {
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
    assert.deepEqual(select([2], Math.sqrt, 0).keys, [{ pose: 0, value: Math.sqrt(2) }]);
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
