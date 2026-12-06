import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { badTiming } from "./badTiming";

describe("badTiming", () => {
  test("refuses the named axis as a parameter, carrying the times and the reason", () => {
    const refusal: AutoMovieMotionHumanRefusal = badTiming("contacts", [0.4, 0.2], "times run backward");
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.axis, "contacts");
    assert.equal(refusal.reason, "times run backward");
  });
});
