import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareHumanArmReachJointsBeyond } from "./prepareHumanArmReachJointsBeyond";

test("reports the greatest range displacement on the requested arm", () => {
  const read = prepareHumanArmReachJointsBeyond("left");
  assert.equal(
    read([{ part: "UpperArm", axis: "flexion", degrees: 0.01 }]),
    null,
  );
  assert.deepEqual(
    read([
      { part: "UpperArm", axis: "flexion", degrees: 2 },
      { part: "LowerArm", axis: "twist", degrees: 3 },
      { part: "Hand", axis: "abduction", degrees: 3 },
    ]),
    { bone: "leftLowerArm", axis: "twist", degrees: 3 },
  );
});
