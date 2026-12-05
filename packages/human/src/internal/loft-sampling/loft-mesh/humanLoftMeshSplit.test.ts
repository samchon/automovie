import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftMeshSplit } from "./humanLoftMeshSplit";

describe("humanLoftMeshSplit", () => {
  test("splits the ranges into pieces by name, copying each vertex once a piece and reindexing", () => {
    const context: IAutoMovieHumanLoftMesh.IContext = {
      positions: [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3],
      indices: [0, 1, 2, 2, 1, 3, 3, 1, 0],
      groups: [
        { name: "skin", start: 0 },
        { name: "nail", start: 3 },
        { name: "skin", start: 6 },
      ],
    };
    const normals: number[] = [0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, -1];
    // Only vertices 0 and 1 carry chart coordinates; the rest read Infinity.
    const coordinates: number[] = [5, 0.1, 0.2, 5, 0.3, 0.4];
    const [skin, nail] = humanLoftMeshSplit(context, normals, coordinates);
    assert.deepEqual(skin, {
      name: "skin",
      positions: [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3],
      normals: [0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, -1],
      indices: [0, 1, 2, 3, 1, 0],
      coordinates: [5, 0.1, 0.2, 5, 0.3, 0.4, Infinity, Infinity, Infinity, Infinity, Infinity, Infinity],
    });
    assert.deepEqual(nail, {
      name: "nail",
      positions: [2, 2, 2, 1, 1, 1, 3, 3, 3],
      normals: [1, 0, 0, 0, 1, 0, 0, 0, -1],
      indices: [0, 1, 2],
      coordinates: [Infinity, Infinity, Infinity, 5, 0.3, 0.4, Infinity, Infinity, Infinity],
    });
  });
});
