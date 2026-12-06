import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { thighBones } from "./thighBones";

test("names each side's thigh-front bone, shank and upper arm, and its wrist only on request", async () => {
  const body = await humanFixtureBody("m-average");
  const thigh = body.surfaces.regions.thighFrontLeft.bone;
  assert.deepEqual(thighBones(body, ["left"], false), [thigh, "leftLowerLeg", "leftUpperArm"]);
  assert.deepEqual(thighBones(body, ["left"], true), [thigh, "leftLowerLeg", "leftUpperArm", "leftHand"]);
  const both = thighBones(body, ["right", "left"], true);
  assert.deepEqual(both.slice(1, 4), ["rightLowerLeg", "rightUpperArm", "rightHand"]);
  assert.equal(both.length, 8);
});
