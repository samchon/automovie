import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { refuse } from "./refuse";

test("refuses the shuffle's parameter on the named axis with the given repair", () => {
  const refused: AutoMovieMotionHumanRefusal = refuse("distance", 3, "shorten the shuffle");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "parameter");
  assert.equal(refused.axis, "distance");
  assert.equal(refused.value, 3);
  assert.equal(refused.reason, "the lateral shuffle cannot use distance as given");
  assert.equal(refused.fix, "shorten the shuffle");
});
