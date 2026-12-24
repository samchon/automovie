import type { IAutoMovieStaging, IAutoMovieStagingGoal, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { frameMotion } from "./frameMotion";
import { layBase } from "./layBase";
import { leadTargets } from "./leadTargets";
import { placeFramesIn } from "./placeFramesIn";
import { straightWays } from "./straightWays";

const { distance } = TRIAL_SETTING.tolerance;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

interface IDrawn {
  readonly answer: ReturnType<typeof straightWays>;

  /** Where the end is on the way as it is, and where the pose half way has it. */
  readonly played: (second: number) => IAutoMovieVector3;
  readonly posed: readonly { readonly second: number; readonly place: IAutoMovieVector3 }[];
}

/** An arm of two hinges about +Y, each a metre long, goes from one side of its root to another place. */
const draw = <Value>(straight: number | undefined, to: IAutoMovieVector3, work: (drawn: IDrawn) => Value): Value => {
  const goal: IAutoMovieStagingGoal = goalOnPlace("reaches", atMoment("end"), onBody("arm", "tip"), to);
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "draws", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 60), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 2), straight === undefined ? goal : { ...goal, approach: { straight } }],
  };
  return withTimed(staging, (timed: ITimed) => {
    const start: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
    const { movement, targets, plans } = valueOf(leadTargets(timed, start, 0));
    const { passes, staging: resolved } = timed;
    const tip = resolved.statements.at(-1)!.frames[1]!;
    const answer = straightWays(timed, movement, targets, plans);
    return work({
      answer,
      played: (second) => valueOf(frameMotion(timed, movement.pieces, [tip], second, second === 0 ? "right" : "left"))[0]!.at.position,
      posed: answer.value.map(({ second, pose }) => ({
        second, place: valueOf(placeFramesIn({ passes, staging: resolved, pose, frames: [tip], relations: [] }))[0]!.at.position,
      })),
    });
  });
};

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1.2 };

describe("A way that is straight in space", (): void => {
  for (const straight of [0.5, 1])
    test(`half of the way the end is drawn to the middle of the line by a share of ${straight}`, (): void => {
      draw(straight, AHEAD, ({ answer, played, posed }) => {
        assert.ok(answer.success);
        const [half] = posed;
        assert.equal(posed.length, 1);
        near(half!.second, 1, TRIAL_SETTING.tolerance.time, "half of an even step");
        const [from, to, there] = [played(0), played(2), played(half!.second)];
        for (const axis of ["x", "y", "z"] as const) {
          const middle: number = (from[axis] + to[axis]) / 2;
          near(half!.place[axis], there[axis] + straight * (middle - there[axis]), 2 * distance, `the place along ${axis}`);
        }
      });
    });

  test("a way that asks for nothing, or that is straight already, gets no pose", (): void => {
    draw(undefined, AHEAD, ({ answer }) => assert.deepEqual(answer, { success: true, value: [] }));
    draw(0, AHEAD, ({ answer }) => assert.deepEqual(answer, { success: true, value: [] }));
    // Its end stays where it is.
    draw(1, { x: Math.sqrt(3), y: 0, z: 0 }, ({ answer }) => assert.deepEqual(answer, { success: true, value: [] }));
  });
});
