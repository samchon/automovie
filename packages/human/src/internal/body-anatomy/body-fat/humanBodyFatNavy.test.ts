import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { humanBodyFatNavy } from "./humanBodyFatNavy";

test("Distinguish an invalid measurement spread from a clamped body fat estimate", () => {
  const work = [16, 32].map((n) => {
    let invented = 0;
    let invalid = 0;
    let valid = 0;
    // Each positive logarithm reads the high word of its argument.
    const words = vi.spyOn(DataView.prototype, "getInt32");
    try {
      for (let i = 0; i < n; ++i) {
        const notes: IAutoMovieConstructionDiagnostic[] = [];
        const start = words.mock.calls.length;
        const percent = i % 2 === 0
          ? humanBodyFatNavy("male", 1750, 600, 450, 900, notes)
          : humanBodyFatNavy("female", 1750, 900, 400, 500, notes);
        invalid += words.mock.calls.length - start;
        assert.equal(percent, 3);
        assert.equal(notes.length, 1);
        if (!notes[0]!.detail.includes("spread") || notes[0]!.detail.includes("clamped")) ++invented;
        const before = words.mock.calls.length;
        const high = humanBodyFatNavy("female", 1000, 200, 900, 1300, notes);
        valid += words.mock.calls.length - before;
        assert.equal(high, 70);
        assert.equal(notes.length, 2);
        assert.match(notes[1]!.detail, /estimate \(8[0-9]\.\d%\).*clamped to 70\.0%\./);
      }
    } finally {
      words.mockRestore();
    }
    assert.ok(valid >= 2 * n);
    return [invented, invalid];
  });
  assert.deepEqual(work, [[0, 0], [0, 0]]);
});

test("unusable stature and overflow in the tape sum each report the unavailable input once", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  assert.equal(humanBodyFatNavy("female", 0, 300, 600, 700, notes), 3);
  assert.equal(humanBodyFatNavy("female", 1700, 300, Number.MAX_VALUE, Number.MAX_VALUE, notes), 3);
  assert.equal(notes.length, 2);
  assert.match(notes[0]!.detail, /stature has no usable logarithm/);
  assert.match(notes[1]!.detail, /measurement spread has no usable logarithm/);
});

test("a 100 cm spread and 100 cm stature give density 1.03771 in the women's equation", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const percent = humanBodyFatNavy("female", 1000, 300, 600, 700, notes);
  assert.ok(Math.abs(percent - (495 / 1.03771 - 450)) < 1e-10);
  assert.deepEqual(notes, []);
});

test("a neck larger than the estimated abdomen reports the lower limit once", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  assert.equal(humanBodyFatNavy("male", 1750, 600, 450, 900, notes), 3);
  assert.deepEqual(notes, [{
    node: "body", contract: "bodyFatPercentage",
    detail: "US Navy body-fat estimate unavailable because the measurement spread has no usable logarithm. Used the lower bound of 3.0%.",
  }]);
});

test("the upper limit keeps the unclamped estimate in the finding", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  assert.equal(humanBodyFatNavy("female", 1000, 200, 900, 1300, notes), 70);
  assert.equal(notes.length, 1);
  assert.match(notes[0]!.detail, /estimate \(8[0-9]\.\d%\).*clamped to 70\.0%\./);
});
