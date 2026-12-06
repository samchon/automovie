import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { closestAxisPoints } from "./closestAxisPoints";
import { vector } from "./vector";

function axis(start: IAutoMovieVector3, end: IAutoMovieVector3) {
  return { start: vector(start), end: vector(end) };
}
function closest(a: ReturnType<typeof axis>, b: ReturnType<typeof axis>): number[][] {
  return closestAxisPoints(a, b).map((point) => point.map((p) => roundMotionKeyFraction(p)));
}

describe("closestAxisPoints", () => {
  test("meets crossing axes at their common perpendicular", () => {
    assert.deepEqual(
      closest(axis({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }), axis({ x: 1, y: 1, z: -1 }, { x: 1, y: 1, z: 1 })),
      [[1, 0, 0], [1, 1, 0]],
    );
  });

  test("clamps to the segment ends a perpendicular misses", () => {
    assert.deepEqual(
      closest(axis({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), axis({ x: 3, y: 1, z: 0 }, { x: 3, y: 2, z: 0 })),
      [[1, 0, 0], [3, 1, 0]],
    );
  });

  test("projects a point axis onto the other axis", () => {
    assert.deepEqual(
      closest(axis({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), axis({ x: -1, y: 1, z: 0 }, { x: 1, y: 1, z: 0 })),
      [[0, 0, 0], [0, 1, 0]],
    );
    assert.deepEqual(
      closest(axis({ x: -1, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }), axis({ x: 0.5, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 })),
      [[0.5, 1, 0], [0.5, 0, 0]],
    );
  });

  test("picks the overlap's first point for parallel axes", () => {
    // Overlap of x in [1, 2]; the second axis's start clamps first.
    assert.deepEqual(
      closest(axis({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }), axis({ x: 1, y: 1, z: 0 }, { x: 3, y: 1, z: 0 })),
      [[1, 0, 0], [1, 1, 0]],
    );
  });
});
