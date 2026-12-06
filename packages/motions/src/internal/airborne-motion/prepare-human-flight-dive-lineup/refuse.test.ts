import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { refuse } from "./refuse";

test("refuses the dive line-up's reach on the given axis", () => {
  const refused: AutoMovieMotionHumanRefusal = refuse("shapes", 2, "lines up too late");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "reach");
  assert.equal(refused.axis, "shapes");
  assert.equal(refused.value, 2);
  assert.equal(refused.fix, "give reachable direct dive shapes that line up in dry air before the measured crossing");
});
