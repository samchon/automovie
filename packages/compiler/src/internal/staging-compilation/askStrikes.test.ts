import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieResolvedFrame, IAutoMovieStagingGoal, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import type { ITimed } from "./ITimed";
import { askStrikes } from "./askStrikes";
import { readPose } from "./readPose";
import { strikesAt } from "./strikesAt";
import { turnStrikes } from "./turnStrikes";

const G: number = -TRIAL_SETTING.gravity.y;

/** Error of a speed whose flight may miss its place by the tolerance after a second, at twice the speed. */
const NEAR: number = 4 * TRIAL_SETTING.tolerance.distance;

/** The block shall be 4 m along X a second after the blow. */
const LANDS: IAutoMovieStagingGoal = goalOnPlace("there", atMoment("lands"), onBody("block"), { x: 4, y: 0, z: 0 });

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The goal of the blow, before and after it was turned and asked for its speed. */
function strike<Value>(isStated: boolean, work: (props: { readonly timed: ITimed; readonly turned: ReturnType<typeof turned>; readonly asked: ITimed; readonly statement: number }) => Value): Value {
  return playBlow({ law: { type: "solid", rebound: 0 }, leaves: isStated ? [4, 0, 0] : [0, 0, 0], more: isStated ? [LANDS] : [] }, (timed, pieces) => {
    const { statement } = strikesAt(timed).get(1)![0]!;
    const facing: ReturnType<typeof turned> = turned(timed, pieces, statement);
    const asked: ITimed = valueOf(askStrikes(facing.timed, { pieces }, facing.strikes, (second) =>
      readPose({ passes: timed.passes, staging: timed.staging, pieces, bodies: [0, 1], second, side: "left" })));
    return work({ timed, turned: facing, asked, statement });
  });
}

function turned(timed: ITimed, pieces: Parameters<typeof turnStrikes>[1]["pieces"], statement: number) {
  return valueOf(turnStrikes(timed, { pieces }, [statement]));
}

function aimOf({ staging }: ITimed, statement: number) {
  const { statement: goal, frames } = staging.statements[statement]!;
  assert.ok(goal.type === "goal" && goal.aim.type === "frame");
  return { aim: goal.aim, around: frames[0]! };
}

/** A direction in the axes of the block, which stands along those of the world. */
function outward(frame: IAutoMovieResolvedFrame, direction: IAutoMovieVector3): IAutoMovieVector3 {
  assert.ok(frame.type === "fixed");
  return AutoMovieGeometryQuaternion.rotateVector(frame.transform.rotation, direction);
}

describe("A strike that shall send its target somewhere", (): void => {
  test("its end points along the push and may turn about it", (): void => {
    strike(true, ({ asked, statement, turned: { strikes: [one] } }) => {
      const { aim: { hold }, around } = aimOf(asked, statement);
      const up: IAutoMovieVector3 = outward(around, { x: 0, y: 1, z: 0 });
      const { normal } = one!.pushed;
      for (const axis of ["x", "y", "z"] as const) near(up[axis], normal[axis], 1e-12, `the push along ${axis}`);
      assert.deepEqual(hold, {
        x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 },
        turnX: { type: "held", value: 0 }, turnY: { type: "open" }, turnZ: { type: "held", value: 0 },
      });
    });
  });

  test("an equal one that keeps on with it is asked for twice its speed, within its own tolerance", (): void => {
    strike(true, ({ asked, statement, turned: { strikes: [one] } }) => {
      const { aim, around } = aimOf(asked, statement);
      const speed: IAutoMovieVector3 = outward(around, aim.velocity!.linear!);
      near(speed.x, 2 * 4, NEAR, "along X");
      near(speed.y, (2 * G) / 2, NEAR, "along Y");
      near(speed.z, 0, NEAR, "along Z");
      assert.equal(aim.speedTolerance, one!.pushed.tolerance);
    });
  });

  test("a later step does not ask it again", (): void => {
    strike(true, ({ asked, statement }) => {
      const again: ReturnType<typeof turned> = turned(asked, [], statement);
      assert.deepEqual([again.timed === asked, again.strikes], [true, []]);
    });
  });

  test("one whose target may leave as it does stays as it is stated", (): void => {
    strike(false, ({ timed, asked }) => assert.equal(asked, timed));
  });
});
