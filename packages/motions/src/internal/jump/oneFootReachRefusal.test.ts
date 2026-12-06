import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { oneFootReachRefusal } from "./oneFootReachRefusal";

test("refuses the one-foot strike's reach on the given axis with its repair", () => {
  const refused: AutoMovieMotionHumanRefusal = oneFootReachRefusal("strike", 0.6, "beyond the leg");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "reach");
  assert.equal(refused.axis, "strike");
  assert.equal(refused.value, 0.6);
  assert.equal(refused.reason, "beyond the leg");
  assert.equal(refused.fix, "stage the incoming flight over a reachable flat strike and clear the free leg");
});
