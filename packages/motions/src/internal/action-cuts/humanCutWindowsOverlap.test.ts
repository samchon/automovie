import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanCutWindowsOverlap } from "./humanCutWindowsOverlap";

type Window = IAutoMovieMotionHumanInterruptRow.IWindow;

test("overlaps share spans with a common interior and named windows with the same two events", () => {
  const cases: [Window, Window, boolean][] = [
    [{ start: 0.2, end: 0.7 }, { start: 0.6, end: 1 }, true],
    [{ start: 0, end: 1 }, { start: 0.4, end: 0.5 }, true],
    // Abutting and disjoint spans share at most an endpoint.
    [{ start: 0.2, end: 0.6 }, { start: 0.6, end: 1 }, false],
    [{ start: 0, end: 0.25 }, { start: 0.5, end: 1 }, false],
    // An empty span has no interior, even inside another span.
    [{ start: 0.5, end: 0.5 }, { start: 0, end: 1 }, false],
    [{ start: "release", end: "end" }, { start: "release", end: "end" }, true],
    [{ start: "release", end: "end" }, { start: "stroke", end: "end" }, false],
    // A window mixing a name and a share overlaps only its exact equal.
    [{ start: "stroke", end: 1 }, { start: "stroke", end: 1 }, true],
    [{ start: "stroke", end: 1 }, { start: 0, end: 1 }, false],
  ];
  for (const [a, b, expected] of cases) {
    assert.equal(humanCutWindowsOverlap(a, b), expected);
    assert.equal(humanCutWindowsOverlap(b, a), expected);
  }
});
