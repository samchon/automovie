import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ordered } from "./ordered";

test("admits an instant after the one before it, equal only when not strict", () => {
  assert.doesNotThrow(() => ordered("until", 0.2, 0.3, true));
  assert.doesNotThrow(() => ordered("until", 0.2, 0.2, false));
  assert.throws(
    () => ordered("until", 0.2, 0.2, true),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === "until" &&
      error.feasible?.kind === "range" &&
      error.feasible.minimum === 0.2 &&
      error.feasible.open === "minimum",
  );
  assert.throws(
    () => ordered("at", 0.5, 0.4, false),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.feasible?.kind === "range" &&
      !("open" in error.feasible),
  );
});
