import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { positive } from "./positive";

test("admits a positive value and refuses zero and below with the open range", () => {
  assert.doesNotThrow(() => positive("apex", Number.MIN_VALUE, "m"));
  for (const value of [0, -0, -1]) {
    assert.throws(
      () => positive("apex", value, "m"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "apex" &&
        error.feasible?.kind === "range" &&
        error.feasible.minimum === 0 &&
        error.feasible.open === "minimum",
    );
  }
});
