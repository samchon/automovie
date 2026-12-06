import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { delaunayNeighboursImplementation } from "./delaunayNeighboursImplementation";

describe("delaunayNeighboursImplementation", () => {
  test("lists each point's edge neighbours once, ascending", () => {
    // Two tetrahedra sharing the face 1-2-3, points 0 and 4 on either side.
    const mesh = {
      tetrahedra: [
        [0, 1, 2, 3],
        [3, 2, 1, 4],
      ] as [number, number, number, number][],
      points: [0, 1, 2, 3, 4].map((x: number) => ({ x, y: 0, z: 0 })),
    };
    assert.deepStrictEqual(delaunayNeighboursImplementation(mesh, 5), [
      [1, 2, 3],
      [0, 2, 3, 4],
      [0, 1, 3, 4],
      [0, 1, 2, 4],
      [1, 2, 3],
    ]);
  });

  test("leaves a point outside every tetrahedron without neighbours", () => {
    const mesh = {
      tetrahedra: [[0, 1, 2, 3]] as [number, number, number, number][],
      points: [0, 1, 2, 3, 4].map((x: number) => ({ x, y: 0, z: 0 })),
    };
    assert.deepStrictEqual(delaunayNeighboursImplementation(mesh, 5)[4], []);
  });
});
