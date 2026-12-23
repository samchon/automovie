import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { width } from "./width";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

function relief(start: number, end: number): IAutoMovieLoftRelief {
  return {
    name: "window",
    stations: { start: 0, end: 1 },
    phases: { start, end },
    axis: [1, 0, 0],
    rows: 4,
    columns: 4,
    heights: new Array<number>(16).fill(0),
  };
}

describe("width", () => {
  test("measures an ordinary window from its start to its end", () => {
    assert.equal(width(relief(0, 1)), 1);
  });

  test("reads equal phases as a full turn", () => {
    assert.equal(width(relief(1, 1)), 2 * Math.PI);
  });

  test("measures a reversed pair across the seam", () => {
    assert.ok(Math.abs(width(relief(6, 0.5)) - (2 * Math.PI - 5.5)) <= 1e-12);
  });
});
