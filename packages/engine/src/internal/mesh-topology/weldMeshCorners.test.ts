import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IWeldMeshCornersResult } from "./IWeldMeshCornersResult";
import { weldMeshCorners } from "./weldMeshCorners";

describe("weldMeshCorners", (): void => {
  test("assigns positional identities in first valid corner order and marks collapsed triangles", (): void => {
    const mesh: IAutoMovieMesh = {
      // Vertices 3 and 4 straddle the first half-nanometre rounding boundary.
      positions: [
        0, 0, 0,
        2, 0, 0,
        0, 2, 0,
        0.25e-9, 0, 0,
        0.75e-9, 0, 0,
        4, 4, 4,
      ],
      indices: [5, 0, 3, 2, 1, 0, 1, 1, 4, 3, 2, 4, 0, 2, 1],
      normals: null,
      uvs: null,
      skin: null,
    };
    const before: IAutoMovieMesh = structuredClone(mesh);
    const welded: IWeldMeshCornersResult = weldMeshCorners(mesh, "corners");

    assert.equal(welded.indices, mesh.indices);
    assert.deepEqual(welded.corners, [
      -1, -1, -1,
      0, 1, 2,
      -1, -1, -1,
      2, 0, 3,
      2, 0, 1,
    ]);
    assert.deepEqual(welded.degenerate, [0, 2]);
    assert.equal(welded.identities, 4);
    assert.deepEqual(mesh, before);
  });

  test("uses render-order physical identities and marks coincident corners degenerate", (): void => {
    const mesh: IAutoMovieMesh = {
      positions: [
        0, 0, 0,
        2, 0, 0,
        0, 2, 0,
        0.25e-9, 0, 0,
        2, 0, 0,
        0, 2, 0,
        3, 3, 3,
      ],
      indices: [4, 5, 3, 0, 1, 2, 1, 4, 2],
      normals: null,
      uvs: null,
      skin: null,
      physicalVertices: {
        sources: [
          { domain: "fabric", id: 900 },
          { domain: "frame", id: 12 },
          { domain: "fabric", id: 7 },
          { domain: "fabric", id: 12 },
          { domain: "fabric", id: 7 },
          { domain: "fabric", id: 900 },
        ],
        vertices: [2, 3, 0, 4, 1, 5, null],
      },
    };
    const before: IAutoMovieMesh = structuredClone(mesh);
    const welded: IWeldMeshCornersResult = weldMeshCorners(
      mesh,
      "physical corners",
    );

    assert.deepEqual(welded.corners, [3, 2, 0, 0, 1, 2, -1, -1, -1]);
    assert.deepEqual(welded.degenerate, [2]);
    assert.equal(welded.identities, 5);
    assert.deepEqual(mesh, before);
  });

  test("owns implicit index and result arrays for each weld", (): void => {
    const mesh: IAutoMovieMesh = {
      positions: [
        0, 0, 0, 2, 0, 0, 0, 2, 0,
        0, 0, 0, 0, 0, 0, 0, 2, 0,
      ],
      indices: null,
      normals: null,
      uvs: null,
      skin: null,
    };
    const first: IWeldMeshCornersResult = weldMeshCorners(
      mesh,
      "unindexed corners",
    );
    const second: IWeldMeshCornersResult = weldMeshCorners(
      mesh,
      "unindexed corners",
    );

    assert.deepEqual(first, second);
    first.indices[0] = 5;
    first.corners[0] = -1;
    first.degenerate[0] = 0;
    assert.deepEqual(second, {
      indices: [0, 1, 2, 3, 4, 5],
      corners: [0, 1, 2, -1, -1, -1],
      degenerate: [1],
      identities: 3,
    });
    assert.equal(mesh.indices, null);
  });
});
