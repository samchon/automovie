import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { entry } from "./entry";

describe("entry", (): void => {
  const motion: Pick<IAutoMovieMotionHumanPrepared, "events" | "end"> = {
    end: 4,
    events: [
      { name: "strike2", time: 3 },
      { name: "strike", time: 1.5 },
      { name: "strikeEnd", time: 0.5 },
      { name: "settle", time: 2 },
    ],
  };
  const window: IAutoMovieMotionHumanInterruptRow.IWindow = { start: 0, end: 1 };

  test("enters a phase cut at the earliest event carrying its marker", (): void => {
    const result: ReturnType<typeof entry> = entry(motion, {
      window, kind: "phase", marker: "strike", entry: 0,
    });
    assert.equal(requireMotionValue(result), 1.5);
  });

  test("enters a cut without a marker at its own instant", (): void => {
    const share: ReturnType<typeof entry> = entry(motion, {
      window, kind: "inertialize", entry: 0.25,
    });
    const event: ReturnType<typeof entry> = entry(motion, {
      window, kind: "inertialize", entry: "settle",
    });
    assert.equal(requireMotionValue(share), 1);
    assert.equal(requireMotionValue(event), 2);
  });

  test("refuses a marker the target action never publishes, offering its events", (): void => {
    const result: ReturnType<typeof entry> = entry(motion, {
      window, kind: "phase", marker: "kick", entry: 0,
    });
    const error: IAutoMovieMotionError = readMotionFinding(result);
    assert.equal(result.value, null);
    assert.equal(error.kind, "cut");
    assert.equal(error.axis, "event");
    assert.equal(error.value, "kick");
    assert.deepEqual(error.feasible, {
      kind: "alternatives",
      values: ["strike2", "strike", "strikeEnd", "settle"],
    });
  });
});
