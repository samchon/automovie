import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanRangeRefusal } from "./createHumanRangeRefusal";

test("createHumanRangeRefusal reports the exact value with its unit and the accepted range", () => {
  const feasible: IAutoMovieMotionHumanRefusal.IFeasible = { kind: "range", minimum: 0, maximum: 2, unit: "m" };
  const refusal: AutoMovieMotionHumanRefusal = createHumanRangeRefusal("reach", 3, feasible, AutoMovieMotionHumanRefusal);
  assert.equal(refusal.kind, "parameter");
  assert.equal(refusal.axis, "reach");
  assert.equal(refusal.value, 3);
  assert.equal(refusal.feasible, feasible);
  assert.equal(refusal.reason, "3 m is outside what reach accepts");
  assert.equal(refusal.fix, "set reach to 0 to 2 m");
});

test("createHumanRangeRefusal writes a bare number for an empty unit", () => {
  const refusal: AutoMovieMotionHumanRefusal = createHumanRangeRefusal(
    "count",
    -1,
    { kind: "range", minimum: 0, maximum: null, unit: "" },
    AutoMovieMotionHumanRefusal,
  );
  assert.equal(refusal.reason, "-1 is outside what count accepts");
  assert.equal(refusal.fix, "set count to at least 0");
});
