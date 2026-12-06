import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionHumanTiming } from "./prepareMotionHumanTiming";

test("times a solid place of known width as a stopping movement", () => {
  // −0.30607 + 0.29727 log10(200 mm) + 0.65 × 0.05 m.
  const aimed: number = -0.30607 + 0.29727 * Math.log10(200) + 0.65 * 0.05;
  assert.equal(prepareMotionHumanTiming({ solid: true, width: 0.05 })(0.2), aimed);
});

test("times free space and an unmeasured target by transport, 0.25 s plus 0.5 s per metre", () => {
  assert.equal(prepareMotionHumanTiming({ solid: false, width: 0.05 })(0.4), 0.45);
  assert.equal(prepareMotionHumanTiming({ solid: true })(0.4), 0.45);
  assert.equal(prepareMotionHumanTiming({ solid: false })(0), 0.25);
});
