import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("throws a parameter refusal on the named axis with its value, reason and fix", () => {
    assert.throws(
      () => refuse("corners", [[0, 0]], "a path needs two distinct corners", "add a corner"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "corners" &&
        error.reason === "a path needs two distinct corners",
    );
  });
});
