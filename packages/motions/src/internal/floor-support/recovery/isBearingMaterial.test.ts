import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { isBearingMaterial } from "./isBearingMaterial";

function material(clearance: number): IAutoMovieMotionHumanContactWindow.IMaterial {
  return { bone: "hips", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 }, clearance };
}

describe("isBearingMaterial", () => {
  test("bears within the foot's bearing clearance on either side of the surface, inclusive", () => {
    for (const clearance of [0, HUMAN_FOOT_BEARING, -HUMAN_FOOT_BEARING, HUMAN_FOOT_BEARING / 2])
      assert.equal(isBearingMaterial(material(clearance)), true, `${clearance}`);
  });

  test("does not bear beyond that clearance or without a material", () => {
    for (const clearance of [HUMAN_FOOT_BEARING * 1.001, -HUMAN_FOOT_BEARING * 1.001, 0.5])
      assert.equal(isBearingMaterial(material(clearance)), false, `${clearance}`);
    assert.equal(isBearingMaterial(undefined), false);
  });
});
