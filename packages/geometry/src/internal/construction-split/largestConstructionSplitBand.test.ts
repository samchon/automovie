import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { largestConstructionSplitBand } from "./largestConstructionSplitBand";
import type { IAutoMovieBlendColumn } from "../../geometry/solid/IAutoMovieBlendColumn";

describe("largestConstructionSplitBand", () => {
  // Unit chord along x with unit end ribbons: the controls along the chord are
  // 0, f/5, 2f/5, 1 - 2f/5, 1 - f/5, 1, monotone while f <= 5/4.
  const column: IAutoMovieBlendColumn = {
    start: { point: [0, 0, 0], first: [1, 0, 0], second: [0, 0, 0] },
    end: { point: [1, 0, 0], first: [1, 0, 0], second: [0, 0, 0] },
  };

  test("keeps a monotone scale", () => {
    assert.equal(largestConstructionSplitBand(column, 1), 1);
  });

  test("bisects a folding scale down to the largest monotone one", () => {
    const f: number | null = largestConstructionSplitBand(column, 2);
    assert.ok(f !== null && Math.abs(f - 1.25) < 1e-11);
  });

  test("reads null when no positive scale keeps the column monotone", () => {
    // A start ribbon against the chord puts the second control at -f/5 < 0 for every f > 0.
    const folded: IAutoMovieBlendColumn = {
      start: { point: [0, 0, 0], first: [-1, 0, 0], second: [0, 0, 0] },
      end: { point: [1, 0, 0], first: [0, 0, 0], second: [0, 0, 0] },
    };
    assert.equal(largestConstructionSplitBand(folded, 1), null);
  });
});
