import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { refusal } from "./refusal";

test("refuses the skydive's reach on the given axis with its repair", () => {
  const refused: AutoMovieMotionHumanRefusal = refusal("deploy", 300, "too low to open");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "reach");
  assert.equal(refused.axis, "deploy");
  assert.equal(refused.value, 300);
  assert.equal(refused.reason, "too low to open");
  assert.equal(refused.fix, "deploy higher or jump from higher");
});
