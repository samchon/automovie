import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanRefusalBand } from "./admitHumanRefusalBand";

test("admitHumanRefusalBand applies each endpoint's inclusion", () => {
  const R = AutoMovieMotionHumanRefusal;
  assert.equal(admitHumanRefusalBand("a", 0, 0, 1, "", undefined, R), 0);
  assert.equal(admitHumanRefusalBand("a", 1, 0, 1, "", undefined, R), 1);
  assert.equal(admitHumanRefusalBand("a", 1, 0, 1, "", "minimum", R), 1);
  assert.equal(admitHumanRefusalBand("a", 0, 0, 1, "", "maximum", R), 0);
  for (const [value, open] of [
    [0, "minimum"],
    [1, "maximum"],
    [0, "both"],
    [1, "both"],
    [-0.1, undefined],
    [1.1, undefined],
  ] as const)
    assert.throws(() => admitHumanRefusalBand("a", value, 0, 1, "", open, R), R);
});

test("admitHumanRefusalBand reports an infinite end as unbounded", () => {
  assert.throws(
    () => admitHumanRefusalBand("a", 1, -Infinity, 0, "m", undefined, AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      (error.feasible as { minimum: number | null }).minimum === null &&
      error.fix === "set a to at most 0 m",
  );
  assert.throws(
    () => admitHumanRefusalBand("a", -1, 0, Infinity, "m", undefined, AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      (error.feasible as { maximum: number | null }).maximum === null &&
      error.fix === "set a to at least 0 m",
  );
});
