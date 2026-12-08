import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJump,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { planJump } from "./planJump";

const SEEDS: readonly string[] = ["s1", "s2", "s3", "s4", "s5", "s6"];

let body: IAutoMovieMotionHumanBody;
beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

/** The take-off, touchdown and settled seconds of a 0.6 m jump at a seed and skill. */
function jump(seed: string, skill: number): Record<string, number> {
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanJump.IParams> =
    {
      ...motionActionContext<IAutoMovieMotionHumanJump.IParams>(
        body,
        { to: { x: 0, y: 0, z: 0.6 } },
        { seed },
      ),
      skill: motionActionContext.skill(skill, seed),
    };
  const events: readonly IAutoMovieMotionEvent[] = planJump(context).events;
  return Object.fromEntries(
    ["takeoff", "touchdown", "settled"].map((name: string) => [
      name,
      events.find((event: IAutoMovieMotionEvent): boolean => event.name === name)!.time,
    ]),
  );
}

/** The spread of the values over their mean. */
function cv(values: readonly number[]): number {
  const mean: number = values.reduce((a, b) => a + b, 0) / values.length;
  return (
    Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length) /
    mean
  );
}

describe("planJump", () => {
  test("replays a seed and moves the push and the rise with another", () => {
    assert.deepEqual(jump("s1", 0.5), jump("s1", 0.5));
    assert.notEqual(jump("s1", 0.5).takeoff, jump("s2", 0.5).takeoff);
  });

  test("keeps the flight to gravity whatever the seed", () => {
    const one = jump("s1", 0.5);
    const two = jump("s2", 0.5);
    assert.ok(
      Math.abs(one.touchdown! - one.takeoff! - (two.touchdown! - two.takeoff!)) < 1e-9,
    );
  });

  test("pushes off quicker and more regularly as an elite than as a novice", () => {
    const novice: number[] = SEEDS.map((seed) => jump(seed, 0).takeoff!);
    const elite: number[] = SEEDS.map((seed) => jump(seed, 1).takeoff!);
    const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
    assert.ok(mean(novice) > mean(elite), `novice ${mean(novice)} s, elite ${mean(elite)} s`);
    assert.ok(cv(novice) > cv(elite), `novice ${cv(novice)}, elite ${cv(elite)}`);
  });
});
