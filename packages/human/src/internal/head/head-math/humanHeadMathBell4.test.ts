import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathBell } from "./humanHeadMathBell";
import { humanHeadMathBell4 } from "./humanHeadMathBell4";

test("Flat-topped head bell meets the plain bell at zero and one", () => {
  assert.equal(humanHeadMathBell4(0), 1);
  assert.ok(Math.abs(humanHeadMathBell4(1) - 1 / Math.E) < 1e-15);
  assert.ok(Math.abs(humanHeadMathBell4(-1) - 1 / Math.E) < 1e-15);
});

test("Flat-topped head bell is flatter inside and steeper outside unit distance", () => {
  assert.ok(humanHeadMathBell4(0.5) > humanHeadMathBell(0.5));
  assert.ok(Math.abs(humanHeadMathBell4(0.5) - Math.exp(-0.0625)) < 1e-15);
  assert.ok(humanHeadMathBell4(1.5) < humanHeadMathBell(1.5));
});
