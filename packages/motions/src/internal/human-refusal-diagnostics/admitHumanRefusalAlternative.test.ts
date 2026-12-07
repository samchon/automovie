import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanRefusalAlternative } from "./admitHumanRefusalAlternative";

test("admitHumanRefusalAlternative returns the declared member equal to the value", () => {
  assert.equal(admitHumanRefusalAlternative("side", "left", ["left", "right"], AutoMovieMotionHumanRefusal), "left");
});

test("admitHumanRefusalAlternative names the alternatives, or asks to leave an empty choice out", () => {
  assert.throws(
    () => admitHumanRefusalAlternative("side", "up", ["left", "right"], AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.reason === 'side has no "up"' &&
      error.fix === "set side to one of left, right",
  );
  assert.throws(
    () => admitHumanRefusalAlternative("side", "up", [], AutoMovieMotionHumanRefusal),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.fix === "leave side out",
  );
});
