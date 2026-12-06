import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeHumanRefusalFeasible } from "./describeHumanRefusalFeasible";

test("describeHumanRefusalFeasible spells each range shape and its excluded ends", () => {
  const cases: [IAutoMovieMotionHumanRefusal.IFeasible, string][] = [
    [{ kind: "range", minimum: 0, maximum: 1, unit: "m" }, "0 to 1 m"],
    [{ kind: "range", minimum: 0, maximum: 1, unit: "m", open: "both" }, "more than 0 to less than 1 m"],
    [{ kind: "range", minimum: 0, maximum: 1, unit: "", open: "minimum" }, "more than 0 to 1"],
    [{ kind: "range", minimum: 2, maximum: null, unit: "s" }, "at least 2 s"],
    [{ kind: "range", minimum: 2, maximum: null, unit: "s", open: "minimum" }, "more than 2 s"],
    [{ kind: "range", minimum: null, maximum: 3, unit: "deg" }, "at most 3 deg"],
    [{ kind: "range", minimum: null, maximum: 3, unit: "deg", open: "maximum" }, "less than 3 deg"],
    [{ kind: "range", minimum: null, maximum: null, unit: "kg" }, "any kg"],
    [{ kind: "range", minimum: 1, maximum: null, unit: "", whole: true }, "at least 1 (a whole number)"],
    [{ kind: "alternatives", values: ["left", "right"] }, "left, right"],
    [{ kind: "alternatives", values: [] }, "none"],
  ];
  for (const [feasible, expected] of cases)
    assert.equal(describeHumanRefusalFeasible(feasible), expected);
});
