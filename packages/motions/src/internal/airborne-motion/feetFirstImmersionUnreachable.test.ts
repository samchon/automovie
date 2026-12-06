import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { feetFirstImmersionUnreachable } from "./feetFirstImmersionUnreachable";

test("refuses the water's reach for the given crossing", () => {
  const refused: AutoMovieMotionHumanRefusal = feetFirstImmersionUnreachable(1.2);
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "reach");
  assert.equal(refused.axis, "water");
  assert.equal(refused.value, 1.2);
  assert.equal(refused.fix, "place the launch and water so the foot crosses on the descending path");
});
