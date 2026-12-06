import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMANOID_REST_FRAMES } from "../../humanoid-rom/HUMANOID_REST_FRAMES";
import { swingTwistRangeFromAxes } from "./swingTwistRangeFromAxes";

describe("swingTwistRangeFromAxes", () => {
  test("has no frame without axes", () => {
    assert.equal(swingTwistRangeFromAxes("leftUpperArm", undefined), undefined);
  });

  test("pairs the axes with the bone's humanoid rest frame", () => {
    const axes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } };
    const frame = swingTwistRangeFromAxes("leftUpperArm", axes)!;
    assert.equal(frame.axes, axes);
    assert.equal(frame.frame, HUMANOID_REST_FRAMES.leftUpperArm);
  });
});
