import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanFloor } from "./admitHumanFloor";

test("admitHumanFloor admits the floor itself only when it is inclusive", () => {
  assert.equal(admitHumanFloor("t", 0, 0, "s", false, AutoMovieMotionHumanRefusal), 0);
  assert.throws(
    () => admitHumanFloor("t", 0, 0, "s", true, AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.fix === "set t to more than 0 s" &&
      (error.feasible as { open?: string }).open === "minimum",
  );
  assert.equal(admitHumanFloor("t", 0.1, 0, "s", true, AutoMovieMotionHumanRefusal), 0.1);
});

test("admitHumanFloor refuses a value below an inclusive floor with an unbounded range", () => {
  assert.throws(
    () => admitHumanFloor("t", -1, 0, "s", false, AutoMovieMotionHumanRefusal),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.fix === "set t to at least 0 s" &&
      !("open" in (error.feasible as object)),
  );
});
