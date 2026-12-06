import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IMeshCrossingSnapshot } from "./IMeshCrossingSnapshot";
import { prepareMeshCrossingGeometry } from "./prepareMeshCrossingGeometry";

describe("prepareMeshCrossingGeometry", () => {
  test("copies the index layout and encloses every triangle", () => {
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 2, 0, 0, 0, 2, 0, 5, 5, 5],
      indices: [0, 1, 2, 2, 1, 0],
      normals: null,
      uvs: null,
      skin: null,
    };
    const snapshot: IMeshCrossingSnapshot = prepareMeshCrossingGeometry(mesh);
    mesh.indices!.fill(3);
    assert.equal(snapshot.positionCount, 12);
    assert.deepEqual(snapshot.indices, [0, 1, 2, 2, 1, 0]);
    assert.deepEqual(snapshot.triangles.map(({ ordinal }) => ordinal), [0, 1]);
    // The unused fourth vertex stays outside the hierarchy's box.
    assert.deepEqual([snapshot.hierarchy?.low, snapshot.hierarchy?.high], [[0, 0, 0], [2, 2, 0]]);
  });

  test("leaves an empty index run without a hierarchy and refuses a partial one", () => {
    const empty: IAutoMovieMesh = { positions: [0, 0, 0], indices: [], normals: null, uvs: null, skin: null };
    assert.equal(prepareMeshCrossingGeometry(empty).hierarchy, undefined);
    assert.throws(() => prepareMeshCrossingGeometry({ ...empty, indices: [0, 0] }), /in threes/);
  });
});
