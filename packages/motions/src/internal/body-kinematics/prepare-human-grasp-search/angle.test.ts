import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { angle } from "./angle";

test("reads a unit quaternion's rotation angle as twice the arccosine of the dot", () => {
  assert.equal(angle(1), 0);
  assert.ok(Math.abs(angle(Math.cos(Math.PI / 8)) - 45) < 1e-12);
  assert.ok(Math.abs(angle(Math.SQRT1_2) - 90) < 1e-12);
  assert.ok(Math.abs(angle(0) - 180) < 1e-12);
});
