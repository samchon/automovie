import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { seatedLeapNoFlight } from "./seatedLeapNoFlight";

test("refuses the seat's reach at the given height with its repair", () => {
  const refused: AutoMovieMotionHumanRefusal = seatedLeapNoFlight(0.45);
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "reach");
  assert.equal(refused.axis, "seat");
  assert.equal(refused.value, 0.45);
  assert.equal(
    refused.fix,
    "stage the seated root above its touchdown height or give it an upward push from the floor",
  );
});
