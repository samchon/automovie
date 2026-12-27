import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyFatNavy } from "./humanBodyFatNavy";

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
    detail: "US Navy body-fat estimate (3.0%) fell outside the admitted [3, 70]% range and was clamped to 3.0%.",
  }]);
});

test("the upper limit keeps the unclamped estimate in the finding", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  assert.equal(humanBodyFatNavy("female", 1000, 200, 900, 1300, notes), 70);
  assert.equal(notes.length, 1);
  assert.match(notes[0]!.detail, /estimate \(8[0-9]\.\d%\).*clamped to 70\.0%\./);
});
