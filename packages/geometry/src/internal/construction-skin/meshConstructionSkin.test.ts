import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { meshConstructionSkin } from "./meshConstructionSkin";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("meshConstructionSkin", () => {
  const owner = (name: string): IAutoMovieSolidMesh.IOwner => ({
    name,
    surface: {
      name,
      orientation: 1,
      jet: (): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
        success: true,
        value: { p: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] },
      }),
    },
    point: () => ({ success: true, value: [0, 0, 0] }),
  });
  const body: IAutoMovieSolidBody.IBody = {
    name: "skin",
    faces: [],
    blends: [],
    mesh: {
      // Two kernel vertices, 1000 kernel units per metre.
      positions: [1000, 2000, -500, 0, 250, 3000],
      indices: [0, 1, 0],
      // One chart triple per vertex, then a trailing kernel row the mesh does not publish.
      coordinates: [0, 1, 0, 1, 1, 1, 9, 9, 9],
      owners: [owner("arm"), owner("trunk")],
    },
  };

  test("scales kernel positions to metres", () => {
    assert.deepEqual(meshConstructionSkin(body).positions, [1, 2, -0.5, 0, 0.25, 3]);
  });

  test("keeps one coordinate triple per vertex", () => {
    assert.deepEqual(meshConstructionSkin(body).coordinates, [0, 1, 0, 1, 1, 1]);
  });

  test("publishes owner names and copies the indices", () => {
    const mesh = meshConstructionSkin(body);
    assert.deepEqual(mesh.owners, ["arm", "trunk"]);
    assert.deepEqual(mesh.indices, [0, 1, 0]);
    assert.notEqual(mesh.indices, body.mesh.indices);
  });
});
