import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHumanCutShare } from "./requireHumanCutShare";

test("admits a share from 0 to 1, both ends included, and any event name", () => {
  for (const value of [0, 0.5, 1, "stroke", ""])
    assert.doesNotThrow((): void => requireHumanCutShare("entry", value));
});

test("refuses a share outside the action on its axis with the range 0 to 1", () => {
  for (const value of [-Number.EPSILON, 1 + Number.EPSILON, -1, 2])
    assert.throws(
      (): void => requireHumanCutShare("window.start", value),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "window.start" &&
        error.value === value &&
        error.feasible?.kind === "range" &&
        error.feasible.minimum === 0 &&
        error.feasible.maximum === 1,
    );
});
