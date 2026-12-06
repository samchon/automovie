import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { feetFirstWaterRefusal } from "./feetFirstWaterRefusal";

test("refuses the feet-first entry by the given kind and axis with one repair", () => {
  for (const kind of ["base", "parameter", "reach", "affordance"] as const) {
    const refused: AutoMovieMotionHumanRefusal = feetFirstWaterRefusal(kind, "water", 0.4, "too shallow");
    assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refused.kind, kind);
    assert.equal(refused.axis, "water");
    assert.equal(refused.value, 0.4);
    assert.equal(refused.reason, "too shallow");
    assert.equal(
      refused.fix,
      "stage a dry level launch and a direct feet-first shape over a patch that contains its entry and stop",
    );
  }
});
