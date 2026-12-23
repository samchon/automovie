import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";

import { isValidControls } from "./isValidControls";

const valid: IAutoMovieRealizeConvexSupportLoft.IControls = {
  tolerance: 1e-6,
  maxPlanes: 4,
  maxEvents: 0,
  maxCells: 4,
  maxVertices: 16,
  minimumDirectionSine: 1e-6,
};

describe("isValidControls", () => {
  test("accepts positive budgets, a zero event budget and a sine inside (0, 1)", () => {
    assert.equal(isValidControls(valid), true);
    assert.equal(isValidControls({ ...valid, minimumDirectionSine: undefined }), true);
  });

  test("rejects each control outside its domain", () => {
    for (const change of [
      { tolerance: 0 },
      { tolerance: -1 },
      { minimumDirectionSine: 0 },
      { minimumDirectionSine: 1 },
      { maxPlanes: 0 },
      { maxCells: 0 },
      { maxVertices: 0 },
      { maxEvents: -1 },
    ] satisfies Partial<IAutoMovieRealizeConvexSupportLoft.IControls>[])
      assert.equal(isValidControls({ ...valid, ...change }), false, JSON.stringify(change));
  });
});
