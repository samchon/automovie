import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { collectSectionNames } from "./collectSectionNames";

test("collects both sections of a ratio before later uses", () => {
  const names = collectSectionNames([
    { id: "share", value: {
      type: "quotient",
      numerator: { type: "section", section: "top", arc: "frontLeft" },
      denominator: { type: "section-height", section: "base" },
    } },
    { id: "again", value: { type: "section-height", section: "top" } },
  ]);
  assert.deepEqual([...names], ["top", "base"]);
});

test("a shared formula contributes each measured section once in first-use order", () => {
  let reads = 0;
  let value: IAutoMovieGarmentDeclaration.Formula = {
    type: "leastBy",
    values: [
      { by: { type: "section-height", get section() { ++reads; return "hip"; } },
        value: { type: "tan", degrees: { type: "section-height", section: "wrist" } } },
      { by: { type: "section", section: "neck", arc: "frontRight" }, value: 0 },
    ],
  };
  for (let i = 0; i < 12; ++i) value = { type: "sum", values: [value, value] };
  const names = collectSectionNames([{ id: "one", value }, { id: "two", value }]);
  assert.deepEqual([...names], ["hip", "wrist", "neck"]);
  assert.equal(reads, 1);
  assert.deepEqual([...collectSectionNames(undefined)], []);
});
