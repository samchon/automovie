import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { playActs } from "../../../internal/test/staging/playActs";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { variationCases } from "./variationCases";

/** What a staging may be off, metres and seconds. */
const TOLERANCE = 0.001;

const { MARK, CROWD } = variationCases;
const REPEATS: readonly number[] = [0, 1, 2, 3, 4, 5];

let compiler: AutoMovieCompiler | undefined;

beforeAll((): void => {
  compiler = new AutoMovieCompiler();
});

afterAll((): void => {
  compiler?.close();
  compiler = undefined;
});

describe("Levels of one act", (): void => {
  let novice: IPlayedActs;
  let practised: IPlayedActs;
  let elite: IPlayedActs;
  let steady: IPlayedActs;

  beforeAll((): void => {
    [novice, practised, elite, steady] = ["novice", "practised", "elite", "steady"].map((level) => playedOf(`variation-palm-${level}`)) as [IPlayedActs, IPlayedActs, IPlayedActs, IPlayedActs];
  });

  test("the same seed misses the same way at every level, by as much as its set says", (): void => {
    // 20, 14 and 8 mm.
    for (const [level, times] of [[novice, 2.5], [practised, 1.75]] as const)
      for (const index of REPEATS) {
        const [far, near] = [missedBy(level, index), missedBy(elite, index)];
        for (const axis of ["x", "y", "z"] as const) assert.ok(Math.abs(far[axis] - times * near[axis]) < (1 + times) * TOLERANCE, `${axis} of ${index}: ${far[axis]} and ${near[axis]}`);
      }
  });

  test("the same holds for the moments", (): void => {
    // 50, 35 and 20 ms.
    for (const [level, times] of [[novice, 2.5], [practised, 1.75]] as const)
      for (const index of REPEATS) assert.ok(Math.abs(lateBy(level, index) - times * lateBy(elite, index)) < (1 + times) * TOLERANCE, `${index}`);
  });

  test("no two repeats of a novice are alike, and all of a steady hand are", (): void => {
    const apart = (acts: IPlayedActs, one: number, other: number): number => {
      const [a, b] = [missedBy(acts, one), missedBy(acts, other)];
      return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    };
    for (const index of REPEATS.slice(1)) {
      assert.ok(apart(novice, index - 1, index) > 2 * TOLERANCE, `${index}`);
      assert.ok(apart(steady, index - 1, index) < 2 * TOLERANCE, `${index}`);
      assert.ok(Math.abs(lateBy(steady, index)) < TOLERANCE);
    }
  });
});

test("nobody in a crowd raises the hand together with another one", (): void => {
  const acts: IPlayedActs = playedOf("variation-crowd");
  const seconds: readonly number[] = CROWD.map((person) => acts.second(`raised ${person}`)).sort((a, b) => a - b);
  seconds.slice(1).forEach((second, index) => assert.ok(second - seconds[index]! > TOLERANCE, `${seconds}`));
});

test("a novice sways as much more than an elite as was measured", (): void => {
  const [novice, elite] = ["novice", "elite"].map((level) => playedOf(`variation-stand-${level}`)) as [IPlayedActs, IPlayedActs];
  const gone = (acts: IPlayedActs, second: number) => acts.frame("a", null, second).position;
  const [far, near] = [gone(novice, 0), gone(elite, 0)];
  for (let second: number = 1; second < 8; second += 0.5)
    for (const axis of ["x", "z"] as const)
      assert.ok(Math.abs(gone(novice, second)[axis] - far[axis] - (4.8 / 3) * (gone(elite, second)[axis] - near[axis])) < 2.6 * TOLERANCE, `${axis} at ${second}`);
});

function playedOf(name: string): IPlayedActs {
  const { misses: _, ...acts } = withStageCompiler(compiler!, () => variationCases().find((one) => one.name === name)!.stage(UNLIKE_PEOPLE[0]));
  return playActs({ ...acts, compiler: compiler! });
}

function missedBy(acts: IPlayedActs, index: number): { readonly x: number; readonly y: number; readonly z: number } {
  const { x, y, z } = acts.frame("a", "rightPalm", acts.second(`shown${index}`)).position;
  return { x: x - MARK.x, y: y - MARK.y, z: z - MARK.z };
}

function lateBy(acts: IPlayedActs, index: number): number {
  return acts.second(`shown${index}`) - acts.second(`shown plan${index}`);
}
