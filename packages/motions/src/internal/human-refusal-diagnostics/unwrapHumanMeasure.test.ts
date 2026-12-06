import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { unwrapHumanMeasure } from "./unwrapHumanMeasure";

test("unwrapHumanMeasure returns an admitted measurement unchanged", () => {
  const measured = { success: true as const, value: 3 };
  assert.equal(unwrapHumanMeasure(measured, undefined, AutoMovieMotionHumanRefusal), measured);
});

test("unwrapHumanMeasure raises the failure on the caller's axis, else the reader's", () => {
  const failure = {
    success: false as const,
    kind: "reach" as const,
    axis: "wrist",
    value: 1.2,
    feasible: null,
    reason: "far",
    fix: "move",
  };
  assert.throws(
    () => unwrapHumanMeasure(failure, "target", AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "target" && error.kind === "reach" && error.value === 1.2,
  );
  assert.throws(
    () => unwrapHumanMeasure(failure, undefined, AutoMovieMotionHumanRefusal),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "wrist",
  );
});
