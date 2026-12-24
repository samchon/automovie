import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { weldMeshVertices } from "./weldMeshVertices";

describe("weldMeshVertices", () => {
  test("numbers points in first-occurrence order and labels them by position", () => {
    // Vertex 2 lies 4e-13 from vertex 0 and welds to it.
    assert.deepEqual(weldMeshVertices([0, 0, 1, 1.5, 0, 0, 4e-13, 0, 1, 1.5, 0, -0]), {
      labels: ["0,0,1", "1.5,0,0"],
      vertices: [0, 1, 0, 1],
    });
  });

  test("welds what rounding parts and nothing wider, at every size", () => {
    for (const size of [2 ** -40, 1, 2 ** 40]) {
      const result = weldMeshVertices([size, 0, 0, size * (1 + 5e-13), 0, 0, size * (1 + 5e-12), 0, 0]);
      assert.deepEqual(result.vertices, [0, 0, 1]);
      assert.equal(result.labels.length, 2);
    }
  });

  test("keeps the largest finite coordinates apart", () => {
    const max: number = Number.MAX_VALUE;
    assert.deepEqual(weldMeshVertices([max, 0, 0, max, 0, 0, -max, 0, 0]).vertices, [0, 0, 1]);
  });

  test("refuses positions that are not whole XYZ tuples", () => {
    assert.throws(() => weldMeshVertices([0, 0]), /complete XYZ tuples/);
  });
});
