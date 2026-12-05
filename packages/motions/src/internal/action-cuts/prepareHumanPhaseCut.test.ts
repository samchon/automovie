import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPhaseCut } from "./prepareHumanPhaseCut";

test("enters at the marker, keeps the stance foot and blends smoothly unless given", () => {
  assert.deepEqual(prepareHumanPhaseCut({ target: "run", marker: "leftHeelStrike" }), {
    target: "run",
    kind: "phase",
    window: "anytime",
    marker: "leftHeelStrike",
    entry: "leftHeelStrike",
    blend: "smooth",
    keep: ["stanceFoot"],
  });
  assert.deepEqual(
    prepareHumanPhaseCut({
      target: "any",
      marker: "plant",
      window: { start: 0.25, end: 0.75 },
      blend: 0.1,
      keep: ["guard"],
    }),
    {
      target: "any",
      kind: "phase",
      window: { start: 0.25, end: 0.75 },
      marker: "plant",
      entry: "plant",
      blend: 0.1,
      keep: ["guard"],
    },
  );
});

test("refuses what the row it declares refuses", () => {
  for (const [props, axis] of [
    [{ window: { start: 0.9, end: 0.1 } }, "window.end"],
    [{ window: { start: 0, end: 1.5 } }, "window.end"],
    [{ blend: -0.5 }, "blend"],
  ] as const)
    assert.throws(
      (): unknown =>
        prepareHumanPhaseCut({ target: "run", marker: "leftHeelStrike", ...props }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis,
    );
});
