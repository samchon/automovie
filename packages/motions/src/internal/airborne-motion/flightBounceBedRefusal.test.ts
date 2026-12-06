import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { flightBounceBedRefusal } from "./flightBounceBedRefusal";

test("refuses the bed's affordance with no value", () => {
  const refused: AutoMovieMotionHumanRefusal = flightBounceBedRefusal("the bed is fixed");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "affordance");
  assert.equal(refused.axis, "bed");
  assert.equal(refused.value, null);
  assert.equal(refused.fix, "name a separately placed movable rigid bed");
});
