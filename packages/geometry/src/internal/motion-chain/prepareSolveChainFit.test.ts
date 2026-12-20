import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareChainFitWorkspace } from "./prepareChainFitWorkspace";
import { prepareSolveChainFit } from "./prepareSolveChainFit";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const FIXED: IAutoMovieJointConstraint = { flexion: null, abduction: null, twist: null };

function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } };
}

/** A wrist rotation of `degrees` about z composed with 0.277 rad about y. */
function requested(degrees: number): IAutoMovieQuaternion {
  const z: number = (degrees * Math.PI) / 360;
  const y: number = 0.277 / 2;
  return {
    x: -Math.sin(z) * Math.sin(y),
    y: Math.cos(z) * Math.sin(y),
    z: Math.sin(z) * Math.cos(y),
    w: Math.cos(z) * Math.cos(y),
  };
}

describe("prepareSolveChainFit", () => {
  test("places a prescribed forearm twist, clamped to its range, independently of the orientation request", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "prescribed-twist-placed",
      bones: [
        { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: FIXED },
        {
          bone: "rightLowerArm",
          parent: "rightUpperArm",
          rest: rest(1),
          constraint: { flexion: { min: 0, max: 135 }, abduction: null, twist: { min: -90, max: 90 } },
        },
        { bone: "rightHand", parent: "rightLowerArm", rest: rest(1), constraint: FIXED },
      ],
    };
    const solve = prepareSolveChainFit(
      prepareChainFitWorkspace({
        skeleton,
        pose: { skeleton: skeleton.id, root: null, joints: [] },
        chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
        topology: indexSkeletonTopology(skeleton),
        jointAxes: { rightUpperArm: AXES, rightLowerArm: { ...AXES, twistPlacement: "distal" }, rightHand: AXES },
        effectorRotation: requested(0.02),
      }),
    );
    for (const [twist, expected] of [[20, 20], [120, 90], [-35, -35]] as const) {
      const result = solve({ x: 0, y: 0, z: 2 }, { swivel: 0, branch: 0, tolerance: 0.01, prescribed: true, twist });
      assert.equal(result.pose.joints.find((joint) => joint.bone === "rightLowerArm")?.twist, expected, `twist ${twist}`);
    }
  });
});
