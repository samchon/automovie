import type { IAutoMoviePreparedChainPlant } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { hingedGeometryOf } from "./hingedGeometryOf";

const prepared: IAutoMoviePreparedChainPlant = {
  lowerOffset: { x: 0, y: 0, z: 0.3 },
  lowerRotation: { x: 0, y: 0, z: 0, w: 1 },
  effectorOffset: { x: 0, y: 0, z: 0.25 },
} as never;
const chain = { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" } as const;

describe("hingedGeometryOf", () => {
  test("reads the mid and end offsets and the mid rest from the preparation", () => {
    const geometry = hingedGeometryOf({ chain } as never, prepared);
    assert.equal(geometry.midOffset, prepared.lowerOffset);
    assert.equal(geometry.midRest, prepared.lowerRotation);
    assert.equal(geometry.endOffset, prepared.effectorOffset);
  });

  test("takes the mid joint's own flexion axis as the hinge, else the default one", () => {
    const flexion = { x: 0, y: 1, z: 0 };
    const own = hingedGeometryOf(
      { chain, jointAxes: { leftLowerLeg: { flexion, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 0, z: 1 } } } } as never,
      prepared,
    );
    assert.equal(own.hinge, flexion);
    assert.equal(hingedGeometryOf({ chain } as never, prepared).hinge, AutoMovieEngineDefaultJointAxes.flexion);
  });
});
