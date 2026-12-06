import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { runLocatedHumanRefusal } from "./runLocatedHumanRefusal";

const where = { performer: "ann", act: "wave", instance: 1 };

test("runLocatedHumanRefusal returns the step's value", () => {
  assert.equal(runLocatedHumanRefusal(where, () => 7, AutoMovieMotionHumanRefusal), 7);
});

test("runLocatedHumanRefusal locates a refusal and passes any other error unchanged", () => {
  assert.throws(
    () =>
      runLocatedHumanRefusal(
        where,
        () => {
          throw new AutoMovieMotionHumanRefusal({ kind: "cut", axis: "cut", value: 0, reason: "r", fix: "f" });
        },
        AutoMovieMotionHumanRefusal,
      ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.performer === "ann" && error.act === "wave",
  );
  const other: Error = new RangeError("x");
  assert.throws(
    () =>
      runLocatedHumanRefusal(
        where,
        () => {
          throw other;
        },
        AutoMovieMotionHumanRefusal,
      ),
    (error: unknown): boolean => error === other,
  );
});
