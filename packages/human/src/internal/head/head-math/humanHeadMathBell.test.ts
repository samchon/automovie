import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathBell } from "./humanHeadMathBell";

test("Head bell peaks at one, is even and falls to 1/e at unit distance", () => {
  assert.equal(humanHeadMathBell(0), 1);
  assert.equal(humanHeadMathBell(0.7), humanHeadMathBell(-0.7));
  assert.ok(Math.abs(humanHeadMathBell(1) - 1 / Math.E) < 1e-15);
  assert.ok(Math.abs(humanHeadMathBell(2) - Math.E ** -4) < 1e-15);
  assert.ok(humanHeadMathBell(0.5) > humanHeadMathBell(1));
});
