import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanRefusalReach } from "./admitHumanRefusalReach";

test("admitHumanRefusalReach admits a length between the reach's ends, inclusive", () => {
  for (const value of [0.2, 0.5, 0.8])
    assert.equal(admitHumanRefusalReach("target", value, 0.8, 0.2, AutoMovieMotionHumanRefusal), value);
});

test("admitHumanRefusalReach refuses with a reach range measured from the body", () => {
  assert.throws(
    () => admitHumanRefusalReach("target", 1, 0.8, 0.2, AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" &&
      error.reason === "target lies 1 m away, outside what this body reaches" &&
      error.fix === "place target at 0.2 to 0.8 m from the body",
  );
  assert.throws(
    () => admitHumanRefusalReach("target", 0.1, Infinity, 0.2, AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      (error.feasible as { maximum: number | null }).maximum === null &&
      error.fix === "place target at at least 0.2 m from the body",
  );
});
