import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { movingMeetingBearingRefusal } from "./movingMeetingBearingRefusal";

describe("movingMeetingBearingRefusal", () => {
  test("refuses the moving hold's bases on the given axis without throwing", () => {
    const refusal: AutoMovieMotionHumanRefusal = movingMeetingBearingRefusal("holds[0]", "a", "the bases part");
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.kind, "base");
    assert.equal(refusal.axis, "holds[0]");
    assert.equal(refusal.reason, "the bases part");
  });
});
