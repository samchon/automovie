import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { flightMatArrivalRefusal } from "./flightMatArrivalRefusal";

test("refuses the mat arrival's reach on the given axis", () => {
  const refused: AutoMovieMotionHumanRefusal = flightMatArrivalRefusal("mat", 3, "beyond the mat");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "reach");
  assert.equal(refused.axis, "mat");
  assert.equal(refused.value, 3);
  assert.equal(refused.fix, "stage a descending approach over a finite mat with feasible material travel");
});
