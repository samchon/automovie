import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanInfluenceQuintic } from "./prepareHumanInfluenceQuintic";

test("meets both values at the span's ends and rises halfway at its middle with resting ends", () => {
  const f = prepareHumanInfluenceQuintic(0.25, 0.75, 0, 0, 2);
  assert.equal(f(0), 0.25);
  assert.equal(f(1), 0.75);
  // 10/8 - 15/16 + 6/32 = 1/2 of the change.
  assert.equal(f(0.5), 0.5);
});

test("leaves each end at its own rate per second and with no acceleration", () => {
  // Rates 3/s and -1/s over a 0.5 s span: 1.5 and -0.5 per unit share.
  const f = prepareHumanInfluenceQuintic(0, 1, 3, -1, 0.5);
  assert.equal(f(0), 0);
  assert.equal(f(1), 1);
  assert.ok(Math.abs((f(1e-6) - f(0)) / 1e-6 - 1.5) < 1e-4);
  assert.ok(Math.abs((f(1) - f(1 - 1e-6)) / 1e-6 + 0.5) < 1e-4);
  // One-sided second differences vanish to first order in the step.
  const e: number = 1e-4;
  assert.ok(Math.abs((f(2 * e) - 2 * f(e) + f(0)) / (e * e)) < 1e-2);
  assert.ok(Math.abs((f(1) - 2 * f(1 - e) + f(1 - 2 * e)) / (e * e)) < 1e-2);
});
