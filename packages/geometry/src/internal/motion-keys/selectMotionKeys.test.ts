import assert from "node:assert/strict";
import { describe, test } from "vitest";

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

  test("the lines between the keys stay near the solved values", (): void => {
    const poses: number[] = range(1201, (i: number): number => 2 * Math.sin(i / 160));
    const valueOf = (x: number): number => Math.max(0, x - 1) ** 2;
    const { keys, solved } = select(poses, valueOf, 0.02);
    assert.ok(solved.length < poses.length / 4, `${solved.length} solves`);
    for (let i: number = 0; i < poses.length; ++i) {
      const next: number = Math.max(1, keys.findIndex(({ pose }): boolean => pose >= i));
      const from = keys[next - 1]!;
      const to = keys[next]!;
      const share: number = (i - from.pose) / (to.pose - from.pose);
      const line: number = from.value + share * (to.value - from.value);
      assert.ok(Math.abs(line - valueOf(poses[i]!)) < 0.025, `pose ${i}`);
    }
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
});
