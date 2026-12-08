import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanArmMoveMove } from "./prepareHumanArmMoveMove";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";

/**
 * An arm's finger writer follows the shape selected by the current sample.
 *
 * Scenarios:
 *
 * 1. A proximal index joint starting at 15 degrees reaches 10 degrees for a flat
 *    hand at half weight with 5 degrees of extra curl.
 * 2. The same input reaches 52.5 degrees for a fist with its 85-degree target
 *    flexion. A reverse query restores the independent flat sample.
 * 3. An explicitly fixed flat shape keeps its angles as the target moves.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the flat and fist samples, the reverse-time query and the fixed-shape preparation with an alternate target.
 * @evidence contracts/development/testing.md#behavioral-verification Passes written target callbacks and a stored synthetic body to HumanArm.move and queries both writers at 0.25, 0.75 and 0.25 s.
 * @evidence contracts/development/testing.md#independent-expectations The flat endpoint is 5 degrees with the added curl, and the fist endpoint is 90. Halfway from the authored 15 degrees gives respectively 10 and 52.5 degrees. The original finger stays at 15.
 */
describe("prepareHumanArmMoveMove", () => {
  test("writes the fingers toward the shape the current sample selects", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const root: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const start: IAutoMovieMotionHumanPosture = {
      root,
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { leftIndexProximal: [15, 0, 0] },
      limbs: {},
    };
    const inputs: IAutoMovieMotionHumanArmTarget.IMove = {
      body,
      side: "left",
      start: 0,
      end: 1,
      origin: { point: root, rotation },
      weight: (): number => 0.5,
      target: (
        _posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanArmTarget.ITarget => ({
        surface: "wrist",
        shape: seconds < 0.5 ? "flat" : "fist",
        point: { x: 2, y: 0, z: 0 },
        bend: { x: 0, y: 1, z: 0 },
        rotation,
        curl: 5,
        offset: root,
      }),
    };
    const move: IAutoMovieMotionHumanPrimitive = prepareHumanArmMoveMove(inputs);
    const fixed = prepareHumanArmMoveMove({
      ...inputs,
      fingerShape: { shape: "flat", curl: 5 },
    });
    assert.ok(move.write(start, 0.25).joints.leftIndexProximal?.[0] === 10 &&
        move.write(start, 0.75).joints.leftIndexProximal?.[0] === 52.5 &&
        move.write(start, 0.25).joints.leftIndexProximal?.[0] === 10 &&
        fixed.write(start, 0.75).joints.leftIndexProximal?.[0] === 10 &&
        start.joints.leftIndexProximal?.[0] === 15, "sampled shapes can change while a fixed hand retains its shape");
  });
});
