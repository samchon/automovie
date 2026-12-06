import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { refuseHumanGroupContact } from "./refuseHumanGroupContact";

describe("refuseHumanGroupContact", () => {
  test("refuses the declaration axis as an affordance without throwing", () => {
    const refusal: AutoMovieMotionHumanRefusal = refuseHumanGroupContact("links", 2, "the bodies overlap");
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.kind, "affordance");
    assert.equal(refusal.axis, "links");
    assert.equal(refusal.reason, "the bodies overlap");
  });
});
