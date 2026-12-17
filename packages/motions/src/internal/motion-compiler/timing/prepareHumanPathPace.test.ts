import assert from "node:assert/strict";
import { test } from "vitest";

import { MOTION_TIME_RESOLUTION } from "../../authored-motion-timing/MOTION_TIME_RESOLUTION";
import type { IHumanPathPace } from "./IHumanPathPace";
import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import type { IHumanPathParameterizationTimed } from "./IHumanPathParameterizationTimed";
import { prepareHumanPathPace } from "./prepareHumanPathPace";

const ROUNDING: number = 1e-9;

test("takes every requested length of a path that may stand still, within every limit", (): void => {
  const problem: IHumanPathParameterizationProblem = arc(0);
  const pace: IHumanPathPace = prepareHumanPathPace(problem)!;
  assert.equal(pace.greatest, null);
  for (let i: number = 0; i <= 20; ++i)
    timed(problem, pace, pace.least * (1 + 0.45 * i));
});

test("has no pace shorter than the fastest traversal", (): void => {
  const pace: IHumanPathPace = prepareHumanPathPace(arc(0))!;
  assert.equal(pace.time(0.99 * pace.least, MOTION_TIME_RESOLUTION), undefined);
});

test("bounds the length of a path that must keep moving", (): void => {
  const problem: IHumanPathParameterizationProblem = arc(0.25);
  const pace: IHumanPathPace = prepareHumanPathPace(problem)!;
  // One meter that is never slower than 0.25 m/s lasts four seconds at most.
  const greatest: number | null = pace.greatest;
  assert.ok(greatest !== null && greatest > pace.least);
  assert.ok(greatest <= 4 + ROUNDING);
  for (let i: number = 0; i <= 10; ++i)
    timed(problem, pace, pace.least + (i / 10) * (greatest - pace.least));
  assert.equal(pace.time(10 * pace.least, MOTION_TIME_RESOLUTION), undefined);
});

test("has no pace when the end speed is out of reach", (): void => {
  assert.equal(prepareHumanPathPace({ ...arc(0), end: 10 }), undefined);
});

/** The length is met and every limit holds at both ends of every interval. */
function timed(
  problem: IHumanPathParameterizationProblem,
  pace: IHumanPathPace,
  seconds: number,
): void {
  const found: IHumanPathParameterizationTimed | undefined = pace.time(
    seconds,
    MOTION_TIME_RESOLUTION,
  );
  assert.ok(found !== undefined, `${seconds} s`);
  assert.ok(Math.abs(found.times.at(-1)! - seconds) <= MOTION_TIME_RESOLUTION);
  for (const limit of problem.velocities)
    for (const [i, speed] of found.velocities.entries())
      for (const [k, derivative] of limit.first[i]!.entries()) {
        assert.ok(derivative * speed <= limit.upper[i]![k]! + ROUNDING);
        assert.ok(derivative * speed >= limit.lower[i]![k]! - ROUNDING);
      }
  for (const [i, u] of found.accelerations.entries())
    for (const at of [i, i + 1])
      for (const axis of [0, 1]) {
        const acceleration: number =
          problem.path.first[at]![axis]! * u +
          problem.path.second[at]![axis]! * found.velocities[at]! ** 2;
        assert.ok(Math.abs(acceleration) <= 1 + ROUNDING);
      }
}

/**
 * One meter along a circle of one half meter, with unit speed and acceleration
 * limits on each axis, and a least speed along the path when `slowest` is
 * positive.
 */
function arc(slowest: number): IHumanPathParameterizationProblem {
  const radius: number = 0.5;
  const gridpoints: number[] = Array.from({ length: 41 }, (_, i) => i / 40);
  const first: number[][] = gridpoints.map((s) => [
    -Math.sin(s / radius),
    Math.cos(s / radius),
  ]);
  return {
    path: {
      gridpoints,
      first,
      second: gridpoints.map((s) => [
        -Math.cos(s / radius) / radius,
        -Math.sin(s / radius) / radius,
      ]),
    },
    velocities: [
      {
        first,
        lower: gridpoints.map(() => [-1, -1]),
        upper: gridpoints.map(() => [1, 1]),
      },
      ...(slowest === 0
        ? []
        : [
            {
              first: gridpoints.map(() => [1]),
              lower: gridpoints.map(() => [slowest]),
              upper: gridpoints.map(() => [1]),
            },
          ]),
    ],
    accelerations: [{ lower: [-1, -1], upper: [1, 1] }],
    start: slowest,
    end: slowest,
  };
}
