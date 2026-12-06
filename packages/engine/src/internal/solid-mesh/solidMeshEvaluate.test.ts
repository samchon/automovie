import type { IAutoMovieSolidMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshEvaluate } from "./solidMeshEvaluate";

describe("solidMeshEvaluate", () => {
  test("reads a vertex through its owner at its stored chart coordinates", () => {
    const mesh: IAutoMovieSolidMesh.IMesh = {
      positions: [],
      indices: [],
      coordinates: [0, 1, 2, 1, 3, 4],
      owners: [
        { name: "floor", point: (a: number, b: number): [number, number, number] => [a, b, 0] },
        { name: "wall", point: (a: number, b: number): [number, number, number] => [0, a, b] },
      ],
    };
    assert.deepEqual(solidMeshEvaluate(mesh, 0), [1, 2, 0]);
    assert.deepEqual(solidMeshEvaluate(mesh, 1), [0, 3, 4]);
  });
});
