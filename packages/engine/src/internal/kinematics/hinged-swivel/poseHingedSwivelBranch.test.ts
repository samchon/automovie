import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { poseHingedSwivelBranch } from "./poseHingedSwivelBranch";

const H: number = Math.SQRT1_2;
const LOWER: IAutoMovieQuaternion = { x: 0, y: 0, z: H, w: H };

describe("poseHingedSwivelBranch", () => {
  test("keeps the lower rotation and turns the aimed upper by the swivel about the line", () => {
    const pose = poseHingedSwivelBranch({ lower: LOWER, line: { x: 1, y: 0, z: 0 }, aim: { x: 0, y: 0, z: 0, w: 1 } });
    const still = pose(0);
    assert.equal(still.lower, LOWER);
    assert.ok(Math.abs(still.upper.w - 1) <= 1e-15);
    // A quarter swivel about +x: (sin 45, 0, 0, cos 45).
    const turned = pose(90).upper;
    assert.ok(Math.abs(turned.x - H) <= 1e-15 && Math.abs(turned.w - H) <= 1e-15);
  });

  test("applies the swivel after the aim", () => {
    // aim = a quarter about +z, swivel = half a turn about +x: aim * swivel = (H, H, 0, 0).
    const turned = poseHingedSwivelBranch({ lower: LOWER, line: { x: 1, y: 0, z: 0 }, aim: LOWER })(180).upper;
    assert.ok(Math.abs(turned.x - H) <= 1e-12 && Math.abs(Math.abs(turned.y) - H) <= 1e-12 && Math.abs(turned.w) <= 1e-12);
  });
});
