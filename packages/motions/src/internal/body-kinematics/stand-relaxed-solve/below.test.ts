import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { below } from "./below";

test("selects each root and every descendant of it, and nothing else", async () => {
  const body = await humanFixtureBody("m-average");
  const arm = below(body, ["leftUpperArm"]);
  for (const bone of ["leftUpperArm", "leftLowerArm", "leftHand"] as const) assert.ok(arm.includes(bone), bone);
  for (const bone of ["leftShoulder", "rightHand", "hips", "head"] as const) assert.ok(!arm.includes(bone), bone);
  assert.equal(below(body, ["hips"]).length, body.skeleton.bones.length);
  assert.deepEqual(below(body, []), []);
});
