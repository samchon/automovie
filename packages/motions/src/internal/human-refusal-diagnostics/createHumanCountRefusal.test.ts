import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanCountRefusal } from "./createHumanCountRefusal";

test("createHumanCountRefusal describes a whole range with no upper bound", () => {
  const refusal: AutoMovieMotionHumanRefusal = createHumanCountRefusal("sweeps", 0.4, 1, AutoMovieMotionHumanRefusal);
  assert.deepEqual(refusal.feasible, { kind: "range", minimum: 1, maximum: null, unit: "", whole: true });
  assert.equal(refusal.value, 0.4);
  assert.equal(refusal.fix, "set sweeps to at least 1 (a whole number)");
});
