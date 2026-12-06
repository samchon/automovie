import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { palmSagitta } from "./palmSagitta";

test("lifts the palm by the sagitta of half its breadth on the thigh's radius", () => {
  // Half the breadth is 0.45 * 0.2 / 2 = 0.045 m; 0.045^2 / (2 * 0.09) = 0.01125 m.
  const lift: number = palmSagitta({ measure: { hand: 0.2, thighRadius: 0.09 } });
  assert.ok(Math.abs(lift - 0.01125) < 1e-15);
  // A thigh twice as wide halves the lift; a hand twice as long quadruples it.
  assert.ok(Math.abs(palmSagitta({ measure: { hand: 0.2, thighRadius: 0.18 } }) - lift / 2) < 1e-15);
  assert.ok(Math.abs(palmSagitta({ measure: { hand: 0.4, thighRadius: 0.09 } }) - 4 * lift) < 1e-15);
});
