import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreHingedArmSwivel, AutoMovieCoreMotionKinematics } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { humanLimbChain } from "./humanLimbChain";
import { prepareFitHumanLimbContact } from "./prepareFitHumanLimbContact";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";

describe("prepareHumanLimbFit (#4778)", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const chain: IAutoMoviePlantChain = humanLimbChain("rightArm");
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const authored: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const goalA: IAutoMovieHumanLimbGoal = {
    point: { x: -0.25, y: 1.15, z: 0.35 },
    bend: { x: -0.35, y: 0.95, z: 0.1 },
  };
  const goalB: IAutoMovieHumanLimbGoal = {
    point: { x: -0.18, y: 1.28, z: 0.42 },
    bend: { x: -0.32, y: 1.0, z: 0.08 },
  };

  test("an unchanged ankle aim needs one fit even when the continuation leaves the bracket", (): void => {
    const point: IAutoMovieVector3 = { x: 0.25, y: 0.125, z: 0.25 };
    const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const goal: IAutoMovieHumanLimbGoal = {
      point, rotation, contact: { x: 0, y: -0.125, z: 0.125 },
      bend: { x: 0.25, y: 0.5, z: 0.5 },
    };
    const workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace =
      prepareHumanLimbFit(body, humanLimbChain("rightLeg"))(pose, goal);
    const contact: ReturnType<typeof prepareFitHumanLimbContact> = prepareFitHumanLimbContact("right", true);
    const calls: IAutoMovieVector3[] = [];
    function solve(
      at: IAutoMovieVector3,
      _near?: IAutoMovieSwivelNear,
      capture?: AutoMovieCoreMotionKinematics.IChainEffectorReading,
    ): IAutoMovieSeededChainFit {
      calls.push(at);
      capture!(rotation, (): IAutoMovieVector3 => at);
      return { pose, seed: { branch: 0, swivel: 90 } };
    }
    const near: IAutoMovieSwivelNear = {
      branch: 0, swivel: 0, aim: { x: 0, y: 0, z: 0 },
      tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
    };
    const result: IAutoMovieSeededChainFit = contact(workspace, goal, solve, near);
    assert.deepEqual(calls, [point]);
    assert.equal(result.seed?.swivel, 90);
    assert.ok(result.seed?.aim !== undefined);
    assert.equal(Math.hypot(result.seed.aim.x, result.seed.aim.y, result.seed.aim.z), 0);

    // Even a distinct one-micrometre aim must retry the original point
    // when its swivel leaves the bracket.
    calls.length = 0;
    contact(workspace, goal, solve, { ...near, aim: { x: 1e-6, y: 0, z: 0 } });
    assert.deepEqual(calls, [{ ...point, x: point.x + 1e-6 }, point]);
  });

  test("reuses one prepared limb binding across multiple goals with zero per-call skeleton preparation and bit-exact fits", () => {
    let jointAxesReads: number = 0;
    let skeletonReads: number = 0;
    const countedBody: IAutoMovieMotionHumanBody = {
      ...body,
      get skeleton(): IAutoMovieMotionHumanBody["skeleton"] {
        ++skeletonReads;
        return body.skeleton;
      },
      poseResolution: {
        ...body.poseResolution,
        get jointAxes(): IAutoMovieMotionHumanBody["poseResolution"]["jointAxes"] {
          ++jointAxesReads;
          return body.poseResolution.jointAxes;
        },
      },
    };

    const fit: ReturnType<typeof prepareHumanLimbFit> = prepareHumanLimbFit(
      countedBody,
      chain,
    );
    const preparedSkeletonReads: number = skeletonReads;
    const preparedJointAxesReads: number = jointAxesReads;

    const goals: readonly IAutoMovieHumanLimbGoal[] = [goalA, goalB, goalA, goalB];
    for (const goal of goals) {
      const workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace =
        fit(pose, goal, undefined, undefined, authored);
      const solved: IAutoMovieSeededChainFit =
        AutoMovieCoreMotionKinematics.prepareSolveSeededChainFit(workspace)(
          goal.point,
        );
      const freshWorkspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace =
        prepareHumanLimbFit(body, chain)(pose, goal, undefined, undefined, authored);
      const expected: IAutoMovieSeededChainFit =
        AutoMovieCoreMotionKinematics.prepareSolveSeededChainFit(freshWorkspace)(
          goal.point,
        );
      assert.deepStrictEqual(solved, expected);
    }

    assert.equal(skeletonReads, preparedSkeletonReads);
    assert.equal(jointAxesReads, preparedJointAxesReads);
  });

  test("keeps preparation work O(1) across N=10 vs N=200 goals and interleaved left/right readers", () => {
    function runGoals(sampleCount: number): readonly [number, number] {
      let jointAxesReads: number = 0;
      let skeletonReads: number = 0;
      const countedBody: IAutoMovieMotionHumanBody = {
        ...body,
        get skeleton(): IAutoMovieMotionHumanBody["skeleton"] {
          ++skeletonReads;
          return body.skeleton;
        },
        poseResolution: {
          ...body.poseResolution,
          get jointAxes(): IAutoMovieMotionHumanBody["poseResolution"]["jointAxes"] {
            ++jointAxesReads;
            return body.poseResolution.jointAxes;
          },
        },
      };
      const rightFit: ReturnType<typeof prepareHumanLimbFit> =
        prepareHumanLimbFit(countedBody, humanLimbChain("rightArm"));
      const leftFit: ReturnType<typeof prepareHumanLimbFit> =
        prepareHumanLimbFit(countedBody, humanLimbChain("leftArm"));
      const prepSkeleton: number = skeletonReads;
      const prepAxes: number = jointAxesReads;
      const leftGoal: IAutoMovieHumanLimbGoal = {
        point: { x: 0.22, y: 1.18, z: 0.36 },
        bend: { x: 0.34, y: 0.96, z: 0.09 },
      };
      for (let i: number = 0; i < sampleCount; ++i) {
        const rightGoal: IAutoMovieHumanLimbGoal = i % 2 === 0 ? goalA : goalB;
        rightFit(pose, rightGoal, undefined, undefined, authored);
        leftFit(pose, leftGoal, undefined, undefined, authored);
      }
      assert.equal(skeletonReads, prepSkeleton);
      assert.equal(jointAxesReads, prepAxes);
      return [skeletonReads, jointAxesReads];
    }

    const [skel10, axes10]: readonly [number, number] = runGoals(10);
    const [skel200, axes200]: readonly [number, number] = runGoals(200);
    assert.equal(skel200, skel10);
    assert.equal(axes200, axes10);
  });
});
