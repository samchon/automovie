import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieKeyframe,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import { prepareCorrectFrame } from "./prepareCorrectFrame";

describe("prepareCorrectFrame", (): void => {
  let reads: number = 0;
  function bone(
    name: AutoMovieHumanoidBone,
    parent: AutoMovieHumanoidBone | null,
    y: number,
    x: number = 0,
  ): IAutoMovieBone {
    const rest: IAutoMovieTransform = {
      translation: { x, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    return {
      bone: name,
      parent,
      get rest(): IAutoMovieTransform {
        reads++;
        return rest;
      },
      constraint: null,
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "s",
    bones: [
      bone("hips", null, 1),
      bone("leftUpperLeg", "hips", -0.1, 0.1),
      bone("leftLowerLeg", "leftUpperLeg", -0.45),
      bone("leftFoot", "leftLowerLeg", -0.45),
    ],
  };
  const resolve: ReturnType<typeof prepareResolvePose> = prepareResolvePose(skeleton);
  const correct: ReturnType<typeof prepareCorrectFrame> = prepareCorrectFrame({
    effectors: [{
      effector: "leftFoot",
      bone: AutoMovieCoreBoneIndex.leftFoot,
      chain: { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" },
    }],
    skeleton,
    topology: indexSkeletonTopology(skeleton),
    jointAxes: {},
    restFrames: {},
  });
  const keyframe: IAutoMovieKeyframe = {
    time: 0,
    pose: { skeleton: "s", root: null, joints: [] },
    expression: null,
    easing: "linear",
    bezier: null,
  };
  test("returns the keyframe untouched without pins", (): void => {
    const corrected: ReturnType<typeof correct> = correct({ keyframe, pins: [], referencePose: undefined });
    assert.equal(corrected.keyframe, keyframe);
    assert.deepEqual(corrected.residuals, []);
  });

  test("binds rig geometry once for a sequence of displaced pins", (): void => {
    let referencePose: IAutoMoviePose | undefined;
    reads = 0;
    for (const z of [0.05, 0.15, 0.1]) {
      const target: IAutoMovieVector3 = { x: 0.1, y: 0.05, z };
      const corrected: ReturnType<typeof correct> = correct({ keyframe, pins: [{ place: 0, target }], referencePose });
      referencePose = corrected.keyframe.pose;
      const foot: IAutoMovieResolvedBone | undefined = resolve(referencePose).find(
        ({ bone }: IAutoMovieResolvedBone): boolean => bone === "leftFoot",
      );
      assert.ok(foot);
      const residual: number = AutoMovieCoreVector3.distance(foot.worldPosition, target);
      // All targets lie inside the 0.9 m reach. Allow 1 pm for the
      // triangle, angle decomposition and FK round trip at metre scale.
      assert.ok(nclose(residual, 0, 1e-12));
      assert.equal(corrected.residuals.length, 1);
      assert.equal(corrected.residuals[0]!.place, 0);
      assert.ok(nclose(corrected.residuals[0]!.residual, residual, 1e-12));
    }
    assert.equal(reads, 0);
  });
});
