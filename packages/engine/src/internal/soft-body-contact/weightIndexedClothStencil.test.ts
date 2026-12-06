import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weightIndexedClothStencil } from "./weightIndexedClothStencil";

describe("weightIndexedClothStencil", () => {
  test("sums the weighted offsets of the later points from the first", () => {
    const points = [
      { x: 1, y: 1, z: 1 },
      { x: 2, y: 1, z: 1 },
      { x: 1, y: 3, z: 1 },
      { x: 1, y: 1, z: 5 },
    ];
    assert.deepEqual(weightIndexedClothStencil(points, [9, 0.5, 0.25, -1]), { x: 0.5, y: 0.5, z: -4 });
  });

  test("ignores the first weight", () => {
    const points = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ];
    assert.deepEqual(
      weightIndexedClothStencil(points, [7, 2, 0, 0]),
      weightIndexedClothStencil(points, [-3, 2, 0, 0]),
    );
  });
});
