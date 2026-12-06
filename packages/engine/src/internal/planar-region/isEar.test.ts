import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isEar } from "./isEar";

describe("isEar", () => {
  test("accepts a convex corner with no other vertex in its triangle", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ];
    assert.deepEqual([0, 1, 2, 3].map((at: number): boolean => isEar(square, [0, 1, 2, 3], at)), [
      true,
      true,
      true,
      true,
    ]);
  });

  test("rejects a reflex corner and a straight subdivision", () => {
    // An L shape; corner 3 at (1, 1) is reflex. Corner 1 is the straight
    // midpoint of the bottom edge.
    const shape = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 2 },
      { x: 0, y: 2 },
    ];
    const ring: number[] = [0, 1, 2, 3, 4, 5, 6];
    assert.equal(isEar(shape, ring, 4), false);
    assert.equal(isEar(shape, ring, 1), false);
  });

  test("rejects a convex corner whose triangle holds another vertex, on its diagonal included", () => {
    const shape = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 2, y: 2 },
      { x: 0, y: 4 },
    ];
    // Corner 0's triangle (4, 0) (0, 0) (0, 4) has (2, 2) on its diagonal.
    assert.equal(isEar(shape, [0, 1, 2, 3, 4], 0), false);
  });
});
