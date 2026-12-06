import { AutoMovieEngineKinematics } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { flexion } from "./flexion";

describe("flexion", () => {
  test("reads no flexion for a bone whose range bounds none", () => {
    // The hips carry the root's free rotation and bound no flexion.
    assert.equal(AutoMovieEngineKinematics.getConstraint("hips", null)?.flexion?.max, undefined);
    assert.equal(flexion("hips"), 0);
  });

  test("reads the same range end for both sides of a limb", () => {
    assert.equal(flexion("leftUpperLeg"), flexion("rightUpperLeg"));
    assert.equal(flexion("leftFoot"), flexion("rightFoot"));
    assert.ok(flexion("leftUpperLeg") > 0);
  });
});
