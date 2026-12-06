import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFloorEntryFeetCheck } from "./prepareFloorEntryFeetCheck";

describe("prepareFloorEntryFeetCheck", () => {
  const check = prepareFloorEntryFeetCheck(
    "a squat starts from both feet",
    "stand on both feet first",
  );

  test("admits an entry bearing on both feet", () => {
    assert.doesNotThrow(() => check(true, true));
  });

  for (const [left, right] of [
    [false, true],
    [true, false],
    [false, false],
  ] as const)
    test(`refuses left ${left}, right ${right} with standing as the alternative and the law's words`, () => {
      assert.throws(
        () => check(left, right),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "base" &&
          error.axis === "base" &&
          error.feasible?.kind === "alternatives" &&
          error.feasible.values.join() === "standing" &&
          error.reason === "a squat starts from both feet" &&
          error.fix === "stand on both feet first",
      );
    });
});
