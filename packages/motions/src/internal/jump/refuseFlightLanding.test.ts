import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { refuseFlightLanding } from "./refuseFlightLanding";

test("refuses the base on its own axis and the reach on any other", () => {
  const base: AutoMovieMotionHumanRefusal = refuseFlightLanding("base", "airborne", "no keyed approach");
  assert.ok(base instanceof AutoMovieMotionHumanRefusal);
  assert.equal(base.kind, "base");
  const reach: AutoMovieMotionHumanRefusal = refuseFlightLanding("landing", 3.1, "beyond the reach");
  assert.equal(reach.kind, "reach");
  assert.equal(reach.axis, "landing");
  assert.equal(reach.value, 3.1);
  assert.equal(reach.reason, "beyond the reach");
  assert.equal(
    reach.fix,
    "stage a keyed approach and a simultaneous landing onto level reachable footprints",
  );
});
