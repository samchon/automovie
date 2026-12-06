import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { footAttitude } from "./footAttitude";

test("reads a level foot's heading and pitch back with no roll", () => {
  const attitude = footAttitude(HumanFootRotation(30, 20));
  assert.ok(nclose(attitude.heading, 30, 1e-7));
  assert.ok(nclose(attitude.pitch, 20, 1e-7));
  assert.ok(nclose(attitude.roll, 0, 1e-9));
});

test("reads a pure roll's size and side from the tilted lateral axis", () => {
  const right = footAttitude(HumanFootRotation(0, 0, 10)).roll;
  const left = footAttitude(HumanFootRotation(0, 0, -10)).roll;
  assert.ok(nclose(Math.abs(right), 10, 1e-7));
  assert.ok(nclose(left, -right, 1e-9));
});
