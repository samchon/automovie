import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { part } from "./part";

test("names the seat for the hips, the limb segment itself for a limb, and the back for the rest", () => {
  assert.equal(part("hips"), "seat");
  for (const bone of ["leftHand", "rightFoot", "leftUpperArm", "rightLowerArm", "leftUpperLeg", "rightLowerLeg"] as const)
    assert.equal(part(bone), bone);
  for (const bone of ["spine", "chest", "neck", "head"] as const) assert.equal(part(bone), "back");
});
