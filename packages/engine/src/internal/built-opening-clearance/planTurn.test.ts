import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planTurn } from "./planTurn";

test("measures the turn about world +Y between two plan directions", () => {
  // A turn phi about +Y takes world +X (plan (1, 0)) to world -Z (plan (0, -1))
  // at +PI/2, since x' = x cos phi + z sin phi and z' = z cos phi - x sin phi.
  assert.equal(planTurn({ x: 1, y: 0 }, { x: 0, y: -1 }), Math.PI / 2);
  assert.equal(planTurn({ x: 1, y: 0 }, { x: 0, y: 1 }), -Math.PI / 2);
  assert.equal(planTurn({ x: 1, y: 0 }, { x: 3, y: 0 }), 0);
  // A half turn has no preferred sign; here the cross term is -0, so -PI.
  assert.equal(planTurn({ x: 1, y: 0 }, { x: -1, y: 0 }), -Math.PI);
});
