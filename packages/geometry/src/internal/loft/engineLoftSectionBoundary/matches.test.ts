import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { matches } from "./matches";
import type {
  IAutoMovieLoftSectionBoundaryControls,
} from "../../../geometry/loft/IAutoMovieLoftSectionBoundaryControls";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";

// Unit extents and half shoulders at rest: log 1 = 0, logit 1/2 = 0, every
// slope and curvature 0.
const inputs: IAutoMovieLoftViewRead.IJets = {
  extents: [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0]],
  shoulders: [[0.5, 0, 0], [0.5, 0, 0], [0.5, 0, 0], [0.5, 0, 0]],
};
const zero = (): number[] => [0, 0, 0, 0, 0, 0, 0, 0];

describe("matches", () => {
  test("accepts the exact transformed controls", () => {
    assert.equal(matches(inputs, { value: zero(), slope: zero(), curvature: zero() }), true);
  });

  test("refuses a control the smallest step away in any row", () => {
    for (const row of ["value", "slope", "curvature"] as const)
      for (const q of [0, 6]) {
        const controls: IAutoMovieLoftSectionBoundaryControls = {
          value: zero(),
          slope: zero(),
          curvature: zero(),
        };
        controls[row][q] = Number.MIN_VALUE;
        assert.equal(matches(inputs, controls), false, `${row} ${q}`);
      }
  });
});
