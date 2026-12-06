import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { isTrackedBeltPath } from "./isTrackedBeltPath";

/** A 1 m by 3 m loop in the plane x = 0.5, its top run toward -Z: shoelace area -6. */
const LOOP: IAutoMovieVector3[] = [
  { x: 0.5, y: 0, z: 0 },
  { x: 0.5, y: 0, z: 3 },
  { x: 0.5, y: 1, z: 3 },
  { x: 0.5, y: 1, z: 0 },
];

describe("isTrackedBeltPath", () => {
  test("admits a loop in the belt plane with a positive YZ area", () => {
    // Reversed, the loop runs its top toward +Z and its shoelace area is +6.
    assert.equal(isTrackedBeltPath([...LOOP].reverse(), 0.5), true);
  });

  test("refuses the same loop wound the other way", () => {
    assert.equal(isTrackedBeltPath(LOOP, 0.5), false);
  });

  test("refuses a vertex off the plane and fewer than three vertices", () => {
    assert.equal(isTrackedBeltPath([...LOOP].reverse(), 0.4), false);
    assert.equal(isTrackedBeltPath(LOOP.slice(0, 2), 0.5), false);
  });
});
