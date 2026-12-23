import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
  readonly keys: Awaited<ReturnType<typeof solveMotionKeys<number>>>;
  readonly solved: number[];
  readonly most: number;
}> {
  const waiting: (() => void)[] = [];
  const solved: number[] = [];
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
  ).finally((): void => {
    done = true;
  });
  while (!done) {
    state = (state * 48_271) % 2_147_483_647;
    waiting.splice(state % Math.max(1, waiting.length), 1)[0]?.();
    await new Promise((resolve): void => void setImmediate(resolve));
  }
  return { keys: await run, solved, most };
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
        assert.ok(most >= Math.min(lanes, 8), `${most} at once`);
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

  test("solves nothing early for a motion that one line follows", async (): Promise<void> => {
    const solved: number[] = [];
    const line = (pose: number): number => {
      solved.push(pose);
      return POSES[0]![0]! + pose;
    };
    const poses: Float64Array[] = Array.from({ length: 400 }, (_: unknown, i: number) => Float64Array.of(i));
    selectMotionKeys(poses, line, miss, 0.05);
    const alone: number[] = solved.splice(0).sort((a: number, b: number): number => a - b);
    await solveMotionKeys(poses, async (pose: number): Promise<number> => line(pose), miss, 0.05, 16);
    assert.deepEqual(solved.sort((a: number, b: number): number => a - b), alone);
  });

  test("fails with the asked value and ignores a failure that nothing asks for", async (): Promise<void> => {
    const fail = (bad: (pose: number) => boolean): Promise<unknown> =>
      solveMotionKeys(
        POSES,
        async (pose: number): Promise<number> => {
          if (bad(pose)) throw new Error(`pose ${pose}`);
          return valueOf(pose);
        },
        miss,
        0.05,
        8,
      );
    await assert.rejects(fail((pose: number): boolean => pose === 100), /pose 100/u);
    assert.deepEqual(await fail((pose: number): boolean => !serial.includes(pose)), expected);
  });
});
