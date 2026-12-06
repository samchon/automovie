import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineKinematics as Kinematics,
  AutoMovieEngineMotionDistalTwist as DistalTwist,
  AutoMovieEngineMotionKinematics as MotionKinematics,
} from "../index";

const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const fixed: IAutoMovieJointConstraint = {
  flexion: null,
  abduction: null,
  twist: null,
};
const hand: IAutoMovieJointPose = {
  bone: "rightHand",
  flexion: 0,
  abduction: 0,
  twist: 0,
};

describe("AutoMovieEngineMotionDistalTwist.prepareSolve", () => {
  test("takes its own axial share from any starting twist and saturates at the range", () => {
    const fit = DistalTwist.prepareSolve({
      lower: "rightLowerArm",
      effector: "rightHand",
      lowerBasis: { ...axes, twistPlacement: "distal" },
      lowerFrame: undefined,
      effectorRest: identity,
      effectorBasis: axes,
      effectorFrame: undefined,
      skeleton: { id: "fixed-wrist", bones: [] },
      clamps: {
        lower: (joint) => ({
          ...joint,
          twist: Math.max(-90, Math.min(90, joint.twist ?? 0)),
        }),
        effector: () => hand,
      },
      projectEffector: () => hand,
    });
    const starts = [0, 45, -70];
    const roundoff = 64 * Number.EPSILON * (180 / Math.PI);
    const solve = (wanted: number, initial: number): number | null =>
      fit({
        joint: { bone: "rightLowerArm", flexion: 0, abduction: 0, twist: initial },
        effector: hand,
        above: identity,
        rotation: requested(wanted),
      }).twist;

    const inside = starts.map((initial) => solve(30, initial));
    const beyond = starts.map((initial) => solve(120, initial));
    for (const value of inside) assert.ok(value !== null && nclose(value, 30, roundoff));
    assert.deepEqual(beyond, [90, 90, 90]);
    for (const i of [2, 1, 0]) {
      assert.equal(solve(120, starts[i]!), beyond[i]);
      assert.equal(solve(30, starts[i]!), inside[i]);
    }
  });
});

describe("AutoMovieEngineMotionKinematics.prepareSolveSeededChainFit", () => {
  test("places the prescribed forearm twist independently of the orientation request", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "prescribed-twist-placed",
      bones: [
        { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: fixed },
        {
          bone: "rightLowerArm",
          parent: "rightUpperArm",
          rest: rest(1),
          constraint: {
            flexion: { min: 0, max: 135 },
            abduction: null,
            twist: { min: -90, max: 90 },
          },
        },
        { bone: "rightHand", parent: "rightLowerArm", rest: rest(1), constraint: fixed },
      ],
    };
    const fit = MotionKinematics.prepareSeededChainFit({
      skeleton,
      pose: { skeleton: skeleton.id, root: null, joints: [] },
      chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
      topology: Kinematics.indexSkeletonTopology(skeleton),
      jointAxes: {
        rightUpperArm: axes,
        rightLowerArm: { ...axes, twistPlacement: "distal" },
        rightHand: axes,
      },
      effectorRotation: requested(0.02),
    });
    const solve = MotionKinematics.prepareSolveSeededChainFit(fit);
    for (const [twist, expected] of [[20, 20], [120, 90], [-35, -35]] as const) {
      const result = solve(
        { x: 0, y: 0, z: 2 },
        { swivel: 0, branch: 0, tolerance: 0.01, prescribed: true, twist },
      );
      const lower = result.pose.joints.find((joint) => joint.bone === "rightLowerArm");
      assert.equal(lower?.twist, expected);
    }
  });
});

function requested(degrees: number): IAutoMovieQuaternion {
  // The wrist's residual is smallest when the forearm takes the request's
  // entire Z share. Compose Z then Y here without a product from the engine.
  const z = (degrees * Math.PI) / 360;
  const y = 0.277 / 2;
  return {
    x: -Math.sin(z) * Math.sin(y),
    y: Math.cos(z) * Math.sin(y),
    z: Math.sin(z) * Math.cos(y),
    w: Math.cos(z) * Math.cos(y),
  };
}

function rest(z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z },
    rotation: identity,
    scale: { x: 1, y: 1, z: 1 },
  };
}
