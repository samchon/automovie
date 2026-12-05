import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { assert, test } from "../../../../../test/src/support/unit";
import type { IFieldThrowKeys } from "./IFieldThrowKeys";
import { fieldThrowKeys } from "./fieldThrowKeys";

test("mirrors the shot wind-up and release while retaining the trunk angles", async () => {
  const body = await humanFixtureBody("m-average");
  const left: IFieldThrowKeys = fieldThrowKeys(body, "shot", "left");
  const right: IFieldThrowKeys = fieldThrowKeys(body, "shot", "right");
  assert.equal(left.wind.pitch, 20);
  assert.equal(right.wind.pitch, 20);
  assert.equal(left.release.pitch, 10);
  assert.equal(right.release.pitch, 10);
  assert.deepEqual(left.wind.joints.leftLowerArm, [140, 0, 0]);
  assert.deepEqual(right.wind.joints.rightLowerArm, [140, 0, 0]);
  assert.deepEqual(left.wind.joints.rightLowerArm, [20, 0, 0]);
  assert.deepEqual(right.wind.joints.leftLowerArm, [20, 0, 0]);
  assert.deepEqual(left.release.joints.leftUpperArm, [120, 30, 0]);
  assert.deepEqual(right.release.joints.rightUpperArm, [120, 30, 0]);
  assert.deepEqual(left.release.joints.rightLowerArm, [30, 0, 0]);
  assert.deepEqual(right.release.joints.leftLowerArm, [30, 0, 0]);
});
