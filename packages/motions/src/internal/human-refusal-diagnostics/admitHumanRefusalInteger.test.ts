import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanRefusalInteger } from "./admitHumanRefusalInteger";

test("admitHumanRefusalInteger admits a whole count at or above the floor without rounding", () => {
  assert.equal(admitHumanRefusalInteger("n", 1, 1, AutoMovieMotionHumanRefusal), 1);
  assert.equal(admitHumanRefusalInteger("n", 7, 1, AutoMovieMotionHumanRefusal), 7);
});

test("admitHumanRefusalInteger refuses a fraction or a count below the floor", () => {
  for (const value of [1.5, 0])
    assert.throws(
      () => admitHumanRefusalInteger("n", value, 1, AutoMovieMotionHumanRefusal),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.value === value,
    );
});
