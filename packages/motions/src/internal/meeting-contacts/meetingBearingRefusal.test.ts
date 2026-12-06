import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { meetingBearingRefusal } from "./meetingBearingRefusal";

describe("meetingBearingRefusal", () => {
  test("keeps the given kind, axis and reason", () => {
    for (const kind of ["affordance", "parameter"] as const) {
      const refusal: AutoMovieMotionHumanRefusal = meetingBearingRefusal(kind, "bearing", 0.4, "the surfaces part");
      assert.equal(refusal.kind, kind);
      assert.equal(refusal.axis, "bearing");
      assert.equal(refusal.reason, "the surfaces part");
    }
  });
});
