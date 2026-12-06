import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { collectRequiredBones } from "./collectRequiredBones";

describe("collectRequiredBones", () => {
  test("requires the root and every bone the motion or the caller names, in code-unit order", () => {
    const bones = collectRequiredBones({
      requiredBones: ["leftFoot"],
      motion: { keyframes: [{ time: 0, pose: { joints: [{ bone: "spine" }, { bone: "hips" }] } }] },
    } as never);
    assert.deepEqual(bones, ["hips", "leftFoot", "spine"]);
  });
  test("requires only the root for a motion without joints", () => {
    assert.deepEqual(collectRequiredBones({ motion: { keyframes: [] } } as never), ["hips"]);
  });
});
