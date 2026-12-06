import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { surveyed } from "./surveyed";

const mesh = (positions: number[], indices: number[] | null): IAutoMovieMesh => ({ positions, normals: null, uvs: null, indices, skin: null });

describe("surveyed", () => {
  test("records the box, each triangle's centroid and area and their sum", () => {
    // Two triangles: the unit right triangle in z = 0 and one of area 2 in x = 0.
    const part: IPlacedContactPart = surveyed("p", "part", mesh([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 2, 0], [0, 1, 2, 0, 4, 3]));
    assert.equal(part.id, "p");
    assert.deepEqual([part.low, part.high], [
      [0, 0, 0],
      [1, 2, 2],
    ]);
    assert.deepEqual(part.centroids, [
      [1 / 3, 1 / 3, 0],
      [0, 2 / 3, 2 / 3],
    ]);
    assert.deepEqual(part.areas, [0.5, 2]);
    assert.equal(part.area, 2.5);
    assert.equal(part.winding([5, 5, 5]).inside, false);
  });

  test("refuses a mesh without triangles by its label", () => {
    assert.throws(() => surveyed("p", "lid part", mesh([], [])), /lid part has no triangle/);
  });
});
