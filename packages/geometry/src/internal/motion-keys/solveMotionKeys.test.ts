import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMotionKey } from "./IMotionKey";
import { selectMotionKeys } from "./selectMotionKeys";
import { solveMotionKeys } from "./solveMotionKeys";

const miss = (from: number, to: number, share: number, value: number): number =>
  Math.abs(value - from - share * (to - from));

/** A motion that moves, holds for a while and moves again. */
const POSES: readonly Float64Array[] = Array.from(
  { length: 101 },
  (_: unknown, i: number): Float64Array =>
    Float64Array.of(i < 40 ? i : i < 70 ? 40 : i - 30, Math.sin(Math.min(i, 40) / 9)),
);

/** A value that bends, jumps between two poses and rests with the motion. */
function valueOf(at: number): number {
  const from: number = Math.floor(at);
  const [a, b]: Float64Array[] = [POSES[from]!, POSES[Math.ceil(at)]!];
  const x: number = a![0]! + (at - from) * (b![0]! - a![0]!);
  return 3 * Math.sin(x / 3) + (x > 12.3 ? 4 : 0);
}

/**
 * Solve with a number of lanes, whose values arrive in an order that a seed
 * decides, and list the solved poses.
 */
async function solve(
  lanes: number,
  seed: number,
): Promise<{
  readonly keys: IMotionKey<number>[];
  /** How many poses had been solved when each key was found. */
  readonly found: number[];
  readonly solved: number[];
  readonly most: number;
}> {
  const waiting: (() => void)[] = [];
  const solved: number[] = [];
  const keys: IMotionKey<number>[] = [];
  const found: number[] = [];
  let most: number = 0;
  let state: number = seed;
  let done: boolean = false;
  const run = solveMotionKeys(
    POSES,
    (pose: number): Promise<number> =>
      new Promise((resolve): void => {
        solved.push(pose);
        waiting.push((): void => resolve(valueOf(pose)));
        most = Math.max(most, waiting.length);
      }),
    miss,
    0.05,
    lanes,
    (key: IMotionKey<number>): void => {
      keys.push(key);
      found.push(solved.length);
    },
  ).finally((): void => {
    done = true;
  });
  while (!done) {
    state = (state * 48_271) % 2_147_483_647;
    waiting.splice(state % Math.max(1, waiting.length), 1)[0]?.();
    await new Promise((resolve): void => void setImmediate(resolve));
  }
  await run;
  return { keys, found, solved, most };
}

describe("solveMotionKeys", (): void => {
  const serial: number[] = [];
  const expected = selectMotionKeys(
    POSES,
    (pose: number): number => {
      serial.push(pose);
      return valueOf(pose);
    },
    miss,
    0.05,
  );

  test.each([1, 2, 3, 8, 32])(
    "selects the keys of the serial choice in %s lanes",
    async (lanes: number): Promise<void> => {
      for (const seed of [1, 77, 4_096]) {
        const { keys, solved, most } = await solve(lanes, seed);
        assert.deepEqual(keys, expected);
        assert.ok(most <= (lanes === 1 ? 1 : lanes + 1), `${most} at once`);
        // After the first split every moving pose may be asked for, more than the lanes.
        assert.ok(most >= lanes, `${most} at once`);
        assert.equal(new Set(solved).size, solved.length, "no pose is solved twice");
        for (const pose of serial) assert.ok(solved.includes(pose));
        // The poses of the hold are solved for nobody.
        assert.ok(!solved.some((pose: number): boolean => pose > 41 && pose < 69 && !serial.includes(pose)));
      }
    },
  );

  test("one lane solves what the serial choice solves, in its order", async (): Promise<void> => {
    assert.deepEqual((await solve(1, 5)).solved, serial);
  });

  test("gives the early keys out while the later ones are unknown", async (): Promise<void> => {
    const { found, solved } = await solve(1, 5);
    assert.equal(found[0], 1);
    // Half of the keys need no more than half of the poses, and a few that look far ahead.
    assert.ok(found[Math.floor(found.length / 2)]! < 0.7 * solved.length, found.join(" "));
  });

  test("solves nothing early for a motion that one line follows", async (): Promise<void> => {
    const solved: number[] = [];
    const line = (pose: number): number => {
      solved.push(pose);
      return POSES[0]![0]! + pose;
    };
    const poses: Float64Array[] = Array.from({ length: 400 }, (_: unknown, i: number) => Float64Array.of(i));
    selectMotionKeys(poses, line, miss, 0.05);
    const alone: number[] = solved.splice(0).sort((a: number, b: number): number => a - b);
    await solveMotionKeys(poses, async (pose: number): Promise<number> => line(pose), miss, 0.05, 16, (): void => undefined);
    assert.deepEqual(solved.sort((a: number, b: number): number => a - b), alone);
  });

  test("tells which poses it needs, and does without the others", async (): Promise<void> => {
    const needed: number[] = [];
    const keys: IMotionKey<number>[] = [];
    await solveMotionKeys(
      POSES,
      async (pose: number, need: Promise<void>): Promise<number> => {
        await need;
        needed.push(pose);
        return valueOf(pose);
      },
      miss,
      0.05,
      8,
      (key: IMotionKey<number>): void => void keys.push(key),
    );
    assert.deepEqual(needed, serial);
    assert.deepEqual(keys, expected);
  });

  test("certifies the lines of the serial choice", async (): Promise<void> => {
    // Up to pose 12 the value is 3 sin(x / 3), whose second derivative is at most a third.
    const bound = (from: number, to: number): number =>
      to <= 12 ? ((to - from) * (to - from)) / 24 + 1e-12 : Infinity;
    const keys: IMotionKey<number>[] = [];
    await solveMotionKeys(
      POSES,
      async (pose: number): Promise<number> => valueOf(pose),
      miss,
      0.05,
      8,
      (key: IMotionKey<number>): void => void keys.push(key),
      undefined,
      bound,
    );
    assert.deepEqual(keys, selectMotionKeys(POSES, valueOf, miss, 0.05, undefined, bound));
    assert.equal(keys[1]!.certified, true);
    assert.equal(keys.at(-1)!.certified, false);
  });

  test("solves for a shrinking bound between pictures even when every picture is zero", async (): Promise<void> => {
    const poses = Array.from({ length: 5 }, (_, i) => Float64Array.of(i));
    const solved: number[] = [];
    const keys: IMotionKey<number>[] = [];
    // Each unit interval has a quadratic arch of height 1. At larger
    // widths the whole range fits inside the squared width.
    const bound = (a: number, b: number): number =>
      (Math.floor(a) === Math.ceil(b) - 1 ? (b - a) ** 2 : Math.max(1, (b - a) ** 2)) + 8 * Number.EPSILON;
    const value = (pose: number): number => {
      const phase = pose - Math.floor(pose);
      return 4 * phase * (1 - phase);
    };
    await solveMotionKeys(poses, async (pose) => {
      solved.push(pose);
      return value(pose);
    }, miss, 0.26, 8, (key) => { keys.push(key); }, undefined, bound);
    assert.deepEqual(keys, selectMotionKeys(poses, value, miss, 0.26, undefined, bound));
    assert.deepEqual(keys.map(({ pose, value }) => [pose, value]),
      Array.from({ length: 9 }, (_, i) => [i / 2, i % 2]));
    assert.ok(keys.every(({ certified }) => certified));
    assert.equal(solved.length, 9);
  });

  test("starts no interior solve when the endpoints prove the whole line", async (): Promise<void> => {
    const poses = Array.from({ length: 65 }, (_, i) => Float64Array.of(i));
    const started: number[] = [];
    const keys: IMotionKey<number>[] = [];
    const line = (pose: number): number => {
      started.push(pose);
      return 2 * pose;
    };
    const direct = poses.map((_, pose) => line(pose));
    assert.equal(started.length, poses.length);
    started.length = 0;
    await solveMotionKeys(poses, async (pose) => line(pose), miss, 0, 8, (key) => {
      keys.push(key);
    }, undefined, () => 0);
    assert.deepEqual(started, [0, 64]);
    assert.deepEqual(keys, [
      { pose: 0, value: direct[0], certified: true },
      { pose: 64, value: direct[64], certified: true },
    ]);
    started.length = 0;
    assert.deepEqual(selectMotionKeys(poses, line, miss, 0, undefined, () => 0), keys);
    assert.deepEqual(started, [0, 64]);
  });

  test("fails with the asked value and ignores a failure that nothing asks for", async (): Promise<void> => {
    const fail = async (bad: (pose: number) => boolean): Promise<IMotionKey<number>[]> => {
      const keys: IMotionKey<number>[] = [];
      await solveMotionKeys(
        POSES,
        async (pose: number): Promise<number> => {
          if (bad(pose)) throw new Error(`pose ${pose}`);
          return valueOf(pose);
        },
        miss,
        0.05,
        8,
        (key: IMotionKey<number>): void => void keys.push(key),
      );
      return keys;
    };
    await assert.rejects(fail((pose: number): boolean => pose === 100), /pose 100/u);
    assert.deepEqual(await fail((pose: number): boolean => !serial.includes(pose)), expected);
  });
});

test("completed guesses stay bounded while the first key is pending", async () => {
  const lanes = 2;
  const started: number[] = [];
  let release!: () => void;
  const first = new Promise<void>((resolve) => { release = resolve; });
  const keys: IMotionKey<number>[] = [];
  const run = solveMotionKeys(POSES, async (pose) => {
    started.push(pose);
    if (pose === 0) await first;
    return valueOf(pose);
  }, miss, 0.05, lanes, (key) => { keys.push(key); });
  await new Promise<void>((resolve) => setImmediate(resolve));
  const pending = [...started];
  release();
  await run;
  assert.deepEqual(keys, selectMotionKeys(POSES, valueOf, miss, 0.05));
  assert.equal(pending[0], 0);
  assert.equal(pending.length, 1 + lanes);
  assert.equal(new Set(started).size, started.length);
});
