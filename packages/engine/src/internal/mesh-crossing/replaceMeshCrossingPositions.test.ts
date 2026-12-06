import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IMeshCrossingSnapshot } from "./IMeshCrossingSnapshot";
import { prepareMeshCrossingGeometry } from "./prepareMeshCrossingGeometry";
import { replaceMeshCrossingPositions } from "./replaceMeshCrossingPositions";

describe("replaceMeshCrossingPositions", () => {
  const source: IMeshCrossingSnapshot = prepareMeshCrossingGeometry({
    positions: [0, 0, 0, 2, 0, 0, 0, 2, 0],
    indices: [0, 1, 2],
    normals: null,
    uvs: null,
    skin: null,
  });

  test("reads new positions through the prepared layout and refits the box", () => {
    const moved: IMeshCrossingSnapshot = replaceMeshCrossingPositions(source, [0, 0, 1, 4, 0, 1, 0, 2, 3]);
    assert.equal(moved.indices, source.indices);
    assert.deepEqual(moved.triangles[0]!.corners, [[0, 0, 1], [4, 0, 1], [0, 2, 3]]);
    assert.deepEqual([moved.hierarchy?.low, moved.hierarchy?.high], [[0, 0, 1], [4, 2, 3]]);
    // The source snapshot keeps its own geometry.
    assert.deepEqual([source.hierarchy?.low, source.hierarchy?.high], [[0, 0, 0], [2, 2, 0]]);
  });

  test("refuses a different position count", () => {
    assert.throws(() => replaceMeshCrossingPositions(source, [0, 0, 0]), /original XYZ position cardinality/);
  });
});
