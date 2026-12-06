import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePreparedChainPlant,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { hingedGeometryOf } from "./hingedGeometryOf";

function rest(z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}
const skeleton: IAutoMovieSkeleton = {
  id: "hinged-geometry",
  bones: [
    { bone: "leftUpperLeg", parent: null, rest: rest(0), constraint: null },
    { bone: "leftLowerLeg", parent: "leftUpperLeg", rest: rest(0.3), constraint: null },
    { bone: "leftFoot", parent: "leftLowerLeg", rest: rest(0.25), constraint: null },
  ],
};
const chain = { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" } as const;
const source: Omit<IAutoMovieFitChainToTargetProps, "target"> = {
  skeleton,
  pose: { skeleton: skeleton.id, root: null, joints: [] },
  chain,
  topology: indexSkeletonTopology(skeleton),
};
const prepared: IAutoMoviePreparedChainPlant = prepareChainFit(source).prepared!;

describe("hingedGeometryOf", () => {
  test("reads the mid and end offsets and the mid rest from the preparation", () => {
    const geometry = hingedGeometryOf(source, prepared);
    assert.equal(geometry.midOffset, prepared.lowerOffset);
    assert.equal(geometry.midRest, prepared.lowerRotation);
    assert.equal(geometry.endOffset, prepared.effectorOffset);
  });

  test("takes the mid joint's own flexion axis as the hinge, else the default one", () => {
    const flexion = { x: 0, y: 1, z: 0 };
    const own = hingedGeometryOf(
      { ...source, jointAxes: { leftLowerLeg: { flexion, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 0, z: 1 } } } },
      prepared,
    );
    assert.equal(own.hinge, flexion);
    assert.equal(hingedGeometryOf(source, prepared).hinge, AutoMovieEngineDefaultJointAxes.flexion);
  });
});
