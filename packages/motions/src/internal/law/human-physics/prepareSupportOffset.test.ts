import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareSupportOffset } from "./prepareSupportOffset";

/** The corners of the square |x| <= 1, |z| <= 1 on the floor, in a scrambled order. */
const square: IAutoMovieVector3[] = [
  { x: 1, y: 0, z: -1 },
  { x: -1, y: 0, z: 1 },
  { x: 1, y: 0, z: 1 },
  { x: -1, y: 0, z: -1 },
];
const east: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

describe("prepareSupportOffset", () => {
  test("moves a centre the least distance along the direction into its support polygon", () => {
    const offset = prepareSupportOffset();
    const cases: [IAutoMovieVector3, number][] = [
      [{ x: 0, y: 0.9, z: 0 }, 0],
      [{ x: 1, y: 0.9, z: 0.5 }, 0],
      [{ x: 2, y: 0.9, z: 0 }, -1],
      [{ x: -3, y: 0.9, z: 0.5 }, 2],
    ];
    for (const [centre, expected] of cases)
      assert.equal(offset({ centre, points: square }, east), expected);
  });

  test("finds no offset when the direction's line misses the polygon", () => {
    const offset = prepareSupportOffset();
    assert.equal(offset({ centre: { x: 0, y: 0, z: 2 }, points: square }, east), null);
  });

  test("finds no offset over fewer than three hull corners", () => {
    const offset = prepareSupportOffset();
    const line: IAutoMovieVector3[] = [
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ];
    assert.equal(offset({ centre: { x: 0, y: 0, z: 0 }, points: line }, east), null);
  });
});
