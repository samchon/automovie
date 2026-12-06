import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planCross } from "./planCross";

test("returns the signed out-of-plane component, positive counter-clockwise", () => {
  assert.equal(planCross({ x: 1, y: 0 }, { x: 0, y: 1 }), 1);
  assert.equal(planCross({ x: 0, y: 1 }, { x: 1, y: 0 }), -1);
  assert.equal(planCross({ x: 2, y: 4 }, { x: 1, y: 2 }), 0);
});
