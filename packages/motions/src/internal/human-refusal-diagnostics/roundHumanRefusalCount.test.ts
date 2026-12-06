import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { roundHumanRefusalCount } from "./roundHumanRefusalCount";

test("roundHumanRefusalCount rounds before comparing with the floor", () => {
  assert.equal(roundHumanRefusalCount("n", 2.5, 1, AutoMovieMotionHumanRefusal), 3);
  assert.equal(roundHumanRefusalCount("n", 0.5, 1, AutoMovieMotionHumanRefusal), 1);
  assert.equal(roundHumanRefusalCount("n", 0, 0, AutoMovieMotionHumanRefusal), 0);
});

test("roundHumanRefusalCount refuses a count that rounds below the floor and reports the given value", () => {
  assert.throws(
    () => roundHumanRefusalCount("n", 0.49, 1, AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "n" && error.value === 0.49,
  );
});
