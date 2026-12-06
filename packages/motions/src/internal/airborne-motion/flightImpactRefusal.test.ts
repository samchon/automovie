import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { flightImpactRefusal } from "./flightImpactRefusal";

test("refuses the target's reach on its own axis and a parameter on any other", () => {
  const target: AutoMovieMotionHumanRefusal = flightImpactRefusal("target", 4, "out of reach");
  assert.ok(target instanceof AutoMovieMotionHumanRefusal);
  assert.equal(target.kind, "reach");
  const launch: AutoMovieMotionHumanRefusal = flightImpactRefusal("velocity", 9, "too fast");
  assert.equal(launch.kind, "parameter");
  assert.equal(launch.axis, "velocity");
  assert.equal(launch.value, 9);
  assert.equal(
    launch.fix,
    "author a velocity-only animated launch and a descending two-foot touchdown on a horizontal plane",
  );
});
