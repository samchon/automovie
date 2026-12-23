import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { gridSolidMeshTouches } from "./gridSolidMeshTouches";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";

describe("gridSolidMeshTouches", () => {
  const turn: number = 2 * Math.PI;
  // A barrier across stations 0..2 at phase 0.5, and one at stations 5..6.
  const chart: ReadonlyMap<number, AutoMovieVector2Tuple> = new Map<number, AutoMovieVector2Tuple>([
    [0, [0, 0.5]],
    [1, [2, 0.5]],
    [2, [5, 0.5]],
    [3, [6, 0.5]],
  ]);
  const trim: IAutoMovieSolidMeshConstraints.ISegment[] = [
    { a: 0, b: 1, turn: 0 },
    { a: 2, b: 3, turn: 0 },
  ];

  test("touches a cell that a cut crosses", () => {
    assert.equal(gridSolidMeshTouches(chart, trim, [0], 1, 1.5, 0.4, 0.6, undefined, 2), true);
  });

  test("skips a barrier outside the cell's stations or phases", () => {
    assert.equal(gridSolidMeshTouches(chart, trim, [1], 1, 1.5, 0.4, 0.6, undefined, 2), false);
    assert.equal(gridSolidMeshTouches(chart, trim, [0], 1, 1.5, 0.6, 0.8, undefined, 2), false);
  });

  test("reads only the candidate barriers", () => {
    assert.equal(gridSolidMeshTouches(chart, trim, [], 1, 1.5, 0.4, 0.6, undefined, 2), false);
  });

  test("lifts a barrier by whole periods onto the cell", () => {
    assert.equal(gridSolidMeshTouches(chart, trim, [0], 1, 1.5, turn + 0.4, turn + 0.6, turn, 2), true);
    assert.equal(gridSolidMeshTouches(chart, trim, [0], 1, 1.5, turn + 0.4, turn + 0.6, undefined, 2), false);
  });
});
