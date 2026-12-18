import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { polygonsOverlapInterior } from "./polygonsOverlapInterior";

const SQUARE: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

function shifted(x: number, y: number): IAutoMoviePlanarPoint[] {
  return SQUARE.map((point) => ({ x: point.x + x, y: point.y + y }));
}

describe("polygonsOverlapInterior", (): void => {
  test("accepts crossing, partial and contained interiors", (): void => {
    assert.equal(polygonsOverlapInterior(SQUARE, shifted(1, 1)), true);
    assert.equal(polygonsOverlapInterior(SQUARE, shifted(1, 0)), true);
    assert.equal(
      polygonsOverlapInterior(SQUARE, [
        { x: 0.5, y: 0.5 },
        { x: 1.5, y: 0.5 },
        { x: 1.5, y: 1.5 },
        { x: 0.5, y: 1.5 },
      ]),
      true,
    );
  });

  test("rejects contact along an edge or at a corner", (): void => {
    assert.equal(polygonsOverlapInterior(SQUARE, shifted(2, 0)), false);
    assert.equal(polygonsOverlapInterior(SQUARE, shifted(0, 2)), false);
    assert.equal(polygonsOverlapInterior(SQUARE, shifted(2, 2)), false);
  });

  test("accepts overlap inside a concave ring", (): void => {
    const concave: IAutoMoviePlanarPoint[] = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 2, y: 2 },
      { x: 0, y: 4 },
    ];
    assert.equal(
      polygonsOverlapInterior(concave, [
        { x: 1, y: 1 },
        { x: 3, y: 1 },
        { x: 3, y: 3 },
        { x: 1, y: 3 },
      ]),
      true,
    );
  });
});
