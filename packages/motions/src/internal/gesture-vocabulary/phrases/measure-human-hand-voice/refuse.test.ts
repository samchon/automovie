import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("throws a motion refusal carrying the given axis", () => {
    assert.throws(
      () => refuse({ kind: "parameter", axis: "notes", value: 0, reason: "r", fix: "f" }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "notes",
    );
  });
});
