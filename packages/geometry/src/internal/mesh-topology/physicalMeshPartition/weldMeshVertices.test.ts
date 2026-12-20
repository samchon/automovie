import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { weldMeshVertices } from "./weldMeshVertices";

describe("weldMeshVertices", () => {
  test("interns grid cells in first-occurrence order", () => {
    // Vertex 2 lies 0.4 nm from vertex 0 and welds to it.
    assert.deepEqual(weldMeshVertices([0, 0, 1, 1, 0, 0, 4e-10, 0, 1, 1, 0, -0]), {
      labels: ["0,0,1000000000", "1000000000,0,0"],
      vertices: [0, 1, 0, 1],
    });
  });

  test("welds a 0.1 nm offset and keeps a micrometre apart", () => {
    const result = weldMeshVertices([0, 0, 0, 1e-10, 0, 0, 1e-6, 0, 0]);
    assert.deepEqual(result.vertices, [0, 0, 1]);
    assert.equal(result.labels.length, 2);
  });

  test("identifies the largest finite coordinates by exact value", () => {
    const max: number = Number.MAX_VALUE;
    assert.deepEqual(weldMeshVertices([max, 0, 0, max, 0, 0, -max, 0, 0]).vertices, [0, 0, 1]);
  });

  test("keeps coordinates past the safe grid apart by exact value", () => {
    const far: number = 1e7;
    const next: number = far + 2e-9;
    assert.deepEqual(weldMeshVertices([far, 0, 0, next, 0, 0]).vertices, [0, 1]);
  });

  test("refuses positions that are not whole XYZ tuples", () => {
    assert.throws(() => weldMeshVertices([0, 0]), /complete XYZ tuples/);
  });
});
