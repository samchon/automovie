import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { placeHumanArmSurfaceProbe } from "./placeHumanArmSurfaceProbe";

interface IProbeCase {
  owner: IAutoMovieMotionHumanArmGeometry.IFrameProbe["owner"];
  bone: IAutoMovieMotionHumanArmGeometry.IFrameProbe["bone"];
  expected: IAutoMovieVector3;
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const CHAIN: Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes"> = {
  shoulder: { x: 1, y: 2, z: 3 },
  elbow: { x: 4, y: 5, z: 6 },
  wrist: { x: 7, y: 8, z: 9 },
  upper: IDENTITY,
  lower: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  hand: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
};

describe("arm surface probe placement", () => {
  it("uses the point and rotation of each owning joint", () => {
    const cases: readonly IProbeCase[] = [
      { owner: "upper", bone: "rightUpperArm", expected: { x: 1, y: 2, z: 4 } },
      { owner: "lower", bone: "rightLowerArm", expected: { x: 5, y: 5, z: 6 } },
      { owner: "hand", bone: "rightHand", expected: { x: 7, y: 7, z: 9 } },
    ];
    for (const { owner, bone, expected } of cases) {
      const point = placeHumanArmSurfaceProbe(CHAIN, {
        owner,
        bone,
        point: { x: 0, y: 0, z: 1 },
        segment: 3,
        corner: 2,
      });
      assert.ok(
        Math.hypot(
          point.x - expected.x,
          point.y - expected.y,
          point.z - expected.z,
        ) < 1e-12,
      );
    }
  });
});
