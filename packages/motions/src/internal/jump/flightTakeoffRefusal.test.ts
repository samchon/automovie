import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { flightTakeoffRefusal } from "./flightTakeoffRefusal";

test("refuses the base on its own axis and a parameter on any other", () => {
  const base: AutoMovieMotionHumanRefusal = flightTakeoffRefusal("base", "seated", "no still ground");
  assert.ok(base instanceof AutoMovieMotionHumanRefusal);
  assert.equal(base.kind, "base");
  const push: AutoMovieMotionHumanRefusal = flightTakeoffRefusal("height", 2.4, "beyond the push");
  assert.equal(push.kind, "parameter");
  assert.equal(push.axis, "height");
  assert.equal(push.value, 2.4);
  assert.equal(push.reason, "beyond the push");
  assert.equal(push.fix, "stage the requested still ground support and author a reachable push");
});
