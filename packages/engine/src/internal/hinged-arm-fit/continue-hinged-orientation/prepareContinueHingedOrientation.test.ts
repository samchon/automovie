import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { indexSkeletonTopology } from "../../kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareChainFit } from "../../motion-chain/prepareChainFit";
import { prepareResolvePose } from "../../pose-resolution/prepareResolvePose";
import { prepareContinueHingedOrientation } from "./prepareContinueHingedOrientation";

const AXES: IAutoMovieJointAxes = {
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

const SKELETON: IAutoMovieSkeleton = {
  id: "continue-rig",
  bones: [
    { bone: "leftUpperLeg", parent: null, rest: rest(0), constraint: { flexion: { min: -120, max: 120 }, abduction: { min: -60, max: 60 }, twist: { min: -90, max: 90 } } },
    { bone: "leftLowerLeg", parent: "leftUpperLeg", rest: rest(0.4), constraint: { flexion: { min: 0, max: 140 }, abduction: null, twist: null } },
    { bone: "leftFoot", parent: "leftLowerLeg", rest: rest(0.4), constraint: { flexion: { min: -50, max: 50 }, abduction: { min: -30, max: 30 }, twist: null } },
  ],
};

describe("prepareContinueHingedOrientation", (): void => {
  test("solves an exact orientation-rooted continuation inside the swivel bracket and verifies FK + pole", (): void => {
    const point = { x: 0, y: 0, z: 0.6 };
    const props: IAutoMovieFitChainToTargetProps = {
      skeleton: SKELETON,
      pose: { skeleton: SKELETON.id, root: null, joints: [] },
      chain: { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" },
      topology: indexSkeletonTopology(SKELETON),
      jointAxes: { leftUpperLeg: AXES, leftLowerLeg: AXES, leftFoot: AXES },
      target: point,
      effectorRotation: { x: 0, y: 0, z: 0, w: 1 },
      bend: { x: 0, y: 1, z: 0.3 },
    };
    const workspace = prepareChainFit(props);
    const continueFit = prepareContinueHingedOrientation(workspace);

    const events: string[] = [];
    const fitted = continueFit(point, { branch: 0, swivel: 0, tolerance: 30 }, (event) => events.push(event));
    assert.ok(fitted !== null);
    assert.ok(events.includes("orientationRootTrial"));
    assert.ok(events.includes("orientationRootAccepted"));

    const resolved = prepareResolvePose(SKELETON, props.jointAxes)(fitted.pose);
    const foot = resolved.find((entry) => entry.bone === "leftFoot")!;
    assert.ok(Math.hypot(foot.worldPosition.x - point.x, foot.worldPosition.y - point.y, foot.worldPosition.z - point.z) <= 1e-4);
  });

  test("declines immediately when effectorRotation or bend pole is absent", (): void => {
    const props: IAutoMovieFitChainToTargetProps = {
      skeleton: SKELETON,
      pose: { skeleton: SKELETON.id, root: null, joints: [] },
      chain: { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" },
      topology: indexSkeletonTopology(SKELETON),
      jointAxes: { leftUpperLeg: AXES, leftLowerLeg: AXES, leftFoot: AXES },
      target: { x: 0, y: 0, z: 0.6 },
    };
    const continueFit = prepareContinueHingedOrientation(prepareChainFit(props));
    assert.equal(continueFit({ x: 0, y: 0, z: 0.6 }, { branch: 0, swivel: 0, tolerance: 30 }), null);
  });
});
