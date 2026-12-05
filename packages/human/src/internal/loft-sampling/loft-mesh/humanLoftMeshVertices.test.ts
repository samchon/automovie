import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftMeshVertices } from "./humanLoftMeshVertices";

describe("humanLoftMeshVertices", () => {
  test("appends the points after the existing vertices and returns their indices", () => {
    const context: IAutoMovieHumanLoftMesh.IContext = { positions: [9, 9, 9], indices: [], groups: [] };
    assert.deepEqual(
      humanLoftMeshVertices(context, [
        [1, 2, 3],
        [4, 5, 6],
      ]),
      [1, 2],
    );
    assert.deepEqual(context.positions, [9, 9, 9, 1, 2, 3, 4, 5, 6]);
    assert.deepEqual(humanLoftMeshVertices(context, []), []);
  });
});
