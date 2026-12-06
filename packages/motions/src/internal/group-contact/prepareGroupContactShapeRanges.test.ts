import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareGroupContactShapeRanges } from "./prepareGroupContactShapeRanges";

/** A unit cube with its minimum corner at `x` along the x axis. */
function cube(x: number): { bounds: IAutoMoviePhysicalShapeBounds.IResult } {
  return { bounds: { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 1 } } };
}

describe("prepareGroupContactShapeRanges", () => {
  test("groups four adjacent shapes under the union of their bounds", () => {
    const shapes = [0, 2, 4, 6, 8, 10].map(cube);
    const ranges = prepareGroupContactShapeRanges(shapes);
    assert.deepEqual(
      ranges.map(({ start, end }) => [start, end]),
      [[0, 4], [4, 6]],
    );
    assert.deepEqual(ranges[0]!.bounds, { min: { x: 0, y: 0, z: 0 }, max: { x: 7, y: 1, z: 1 } });
    assert.deepEqual(ranges[1]!.bounds, { min: { x: 8, y: 0, z: 0 }, max: { x: 11, y: 1, z: 1 } });
  });

  test("bounds every member of its range", () => {
    const shapes = [3, -2, 5, 1, 0.5].map(cube);
    for (const { start, end, bounds } of prepareGroupContactShapeRanges(shapes)) {
      if (bounds === undefined) continue;
      for (let i: number = start; i < end; ++i) {
        const { min, max } = shapes[i]!.bounds;
        assert.ok(bounds.min.x <= min.x && max.x <= bounds.max.x, `${i}`);
      }
    }
  });

  test("gives a lone trailing shape or a range with an unbounded member no union", () => {
    const lone = prepareGroupContactShapeRanges([0, 2, 4, 6, 8].map(cube));
    assert.deepEqual(lone[1], { start: 4, end: 5, bounds: undefined });
    const open = prepareGroupContactShapeRanges([
      cube(0),
      { bounds: { min: { x: -Infinity, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } } },
    ]);
    assert.equal(open[0]!.bounds, undefined);
  });
});
