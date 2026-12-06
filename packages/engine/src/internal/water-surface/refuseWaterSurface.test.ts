import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseWaterSurface } from "./refuseWaterSurface";

test("states no feasible range unless one is given", () => {
  assert.deepEqual(refuseWaterSurface("waves", "waves[2].length", -1, "Lengthen it."), {
    success: false,
    type: "waves",
    axis: "waves[2].length",
    value: -1,
    feasible: null,
    fix: "Lengthen it.",
  });
});

test("carries a given feasible range", () => {
  assert.deepEqual(
    refuseWaterSurface("steepness", "choppiness", 2, "Lower it.", {
      type: "range",
      minimum: 0,
      maximum: 1,
      unit: "ratio",
    }),
    {
      success: false,
      type: "steepness",
      axis: "choppiness",
      value: 2,
      feasible: { type: "range", minimum: 0, maximum: 1, unit: "ratio" },
      fix: "Lower it.",
    },
  );
});
