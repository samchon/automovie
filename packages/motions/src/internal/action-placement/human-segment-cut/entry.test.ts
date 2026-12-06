import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { entry } from "./entry";

describe("entry", () => {
  const motion = {
    end: 4,
    events: [
      { name: "strike2", time: 3 },
      { name: "strike", time: 1.5 },
      { name: "strikeEnd", time: 0.5 },
      { name: "settle", time: 2 },
    ],
  };
  // Only the row's kind, marker and entry are read.
  const row = (fields: object): IAutoMovieMotionHumanInterruptRow => fields as IAutoMovieMotionHumanInterruptRow;

  test("enters a phase cut at the earliest event carrying its marker", () => {
    assert.equal(entry(motion, row({ kind: "phase", marker: "strike", entry: 0 })), 1.5);
  });

  test("enters a cut without a marker at its own instant", () => {
    assert.equal(entry(motion, row({ kind: "time", entry: 0.25 })), 1);
    assert.equal(entry(motion, row({ kind: "time", entry: "settle" })), 2);
  });

  test("refuses a marker the target action never publishes, offering its events", () => {
    assert.throws(
      () => entry(motion, row({ kind: "phase", marker: "kick", entry: 0 })),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "cut" &&
        error.axis === "event" &&
        error.value === "kick" &&
        JSON.stringify(error.feasible) ===
          JSON.stringify({ kind: "alternatives", values: ["strike2", "strike", "strikeEnd", "settle"] }),
    );
  });
});
