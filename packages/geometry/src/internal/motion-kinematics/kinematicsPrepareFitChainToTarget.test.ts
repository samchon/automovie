import { nclose } from "@automovie/config";
import type {
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import { kinematicsPrepareFitChainToTarget } from "./kinematicsPrepareFitChainToTarget";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

function rest(z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

test("bind the source once, preserve a refused pose and reach only to the measured shell", () => {
  let captures: number = 0;
  function arm(forearm: number): (target: IAutoMovieVector3) => IAutoMovieVector3 {
    const skeleton: IAutoMovieSkeleton = {
      id: "arm",
      bones: [
        {
          bone: "rightUpperArm", parent: null, rest: rest(0),
          constraint: {
            flexion: { min: -170, max: 170 },
            abduction: { min: -170, max: 170 },
            twist: { min: -90, max: 90 },
          },
        },
        {
          bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(1),
          constraint: { flexion: { min: 0, max: 145 }, abduction: null, twist: null },
        },
        {
          bone: "rightHand", parent: "rightLowerArm", rest: rest(forearm),
          constraint: { flexion: null, abduction: null, twist: null },
        },
      ],
    };
    const topology = indexSkeletonTopology(skeleton);
    const jointAxes = { rightUpperArm: axes, rightLowerArm: axes, rightHand: axes };
    const source: IAutoMoviePose = { skeleton: "arm", root: null, joints: [] };
    const fit = kinematicsPrepareFitChainToTarget({
      skeleton, topology, jointAxes,
      chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
      get pose(): IAutoMoviePose {
        ++captures;
        return source;
      },
    });
    const read = prepareResolvePose(skeleton, jointAxes, undefined, topology, ["rightHand"]);
    return (target: IAutoMovieVector3): IAutoMovieVector3 => {
      const solved: IAutoMoviePose = fit(target);
      if (target.x === 0 && target.y === 0 && target.z === 0) assert.equal(solved, source);
      return read(solved).find((bone) => bone.bone === "rightHand")!.worldPosition;
    };
  }

  // Full extension fixes the hand at the sum of the link lengths, within
  // the existing one-micrometre chain placement tolerance.
  const up = { x: 0, y: 3, z: 0 };
  const root = { x: 0, y: 0, z: 0 };
  const first = arm(1);
  assert.equal(captures, 1);
  assert.ok(nclose(first(up).y, 2, 1e-6));
  assert.ok(nclose(first(root).z, 2, 1e-6));
  assert.ok(nclose(first(up).y, 2, 1e-6));
  assert.equal(captures, 1);
  const shorter = arm(0.5);
  assert.ok(nclose(shorter(root).z, 1.5, 1e-6));
  assert.ok(nclose(shorter(up).y, 1.5, 1e-6));
  assert.ok(nclose(first(up).y, 2, 1e-6));
  assert.equal(captures, 2);
});
