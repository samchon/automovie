import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import {
  prepareHumanPerformanceBones,
} from "../human-performance-reading/prepareHumanPerformanceBones";
import { prepareSolveHumanGoals } from "./prepareSolveHumanGoals";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";

/**
 * A leg's prepared continuation seed is read only when that leg has a goal.
 *
 * Scenarios:
 *
 * 1. Free, planted and contact left-leg goals all read their left seed alongside
 *    a free right-leg goal's right seed.
 * 2. A single goal reads only its leg's seed. No goals read neither seed.
 */
describe("prepareSolveHumanGoals", () => {
  test("reads a leg's continuation seed only where that leg has a goal", async () => {
    const { state, context } = await standingPerformanceState();
    const { body, entry }: typeof context = context;
    const bones: IAutoMovieResolvedBones =
      prepareHumanPerformanceBones(state, "actor")(0);
    const leftFoot: IAutoMovieResolvedBone =
      bones[AutoMovieCoreBoneIndex.leftFoot]!;
    const rightFoot: IAutoMovieResolvedBone =
      bones[AutoMovieCoreBoneIndex.rightFoot]!;
    const left: IAutoMovieHumanLimbGoal = {
      point: leftFoot.worldPosition,
      bend: bones[AutoMovieCoreBoneIndex.leftLowerLeg]!.worldPosition,
    };
    const right: IAutoMovieHumanLimbGoal = {
      point: rightFoot.worldPosition,
      bend: bones[AutoMovieCoreBoneIndex.rightLowerLeg]!.worldPosition,
    };
    const local = { x: 0, y: -0.04, z: 0.12 };
    const contact: IAutoMovieHumanLimbGoal = {
      ...left,
      point: AutoMovieCoreVector3.add(
        left.point,
        AutoMovieCoreQuaternion.rotateVector(leftFoot.worldRotation, local),
      ),
      rotation: leftFoot.worldRotation,
      contact: local,
    };

    const leftSeed: IAutoMovieSwivelSeed | null =
      prepareReadHumanLimbSeed(body, "leftLeg")(entry.pose);
    const rightSeed: IAutoMovieSwivelSeed | null =
      prepareReadHumanLimbSeed(body, "rightLeg")(entry.pose);
    const solve = prepareSolveHumanGoals(body);
    let leftReads: number = 0;
    let rightReads: number = 0;
    const near: IAutoMovieMotionHumanResolveHumanPosture.INear = {
      get leftLeg(): IAutoMovieSwivelNear | undefined {
        ++leftReads;
        return leftSeed === null ? undefined : { ...leftSeed, tolerance: 1 };
      },
      get rightLeg(): IAutoMovieSwivelNear | undefined {
        ++rightReads;
        return rightSeed === null ? undefined : { ...rightSeed, tolerance: 1 };
      },
    };
    function demand(
      limbs: IAutoMovieMotionHumanPosture["limbs"],
    ): readonly [boolean, boolean] {
      leftReads = 0;
      rightReads = 0;
      solve({
        posture: entry.posture,
        read: entry.posture,
        limbs,
        near,
        legs: undefined,
      });
      return [leftReads > 0, rightReads > 0];
    }

    for (const [name, goal] of [
      ["free", left],
      ["planted", { ...left, planted: true }],
      ["contact", contact],
    ] as const)
      assert.deepStrictEqual(demand({ leftLeg: goal, rightLeg: right }), [true, true], `a ${name} left goal reads the same leg's continuation`);
    assert.deepStrictEqual(demand({ leftLeg: left }), [true, false], "only the left leg has a goal");
    assert.deepStrictEqual(demand({}), [false, false], "neither leg has a goal");
  });
});
