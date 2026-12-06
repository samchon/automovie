import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IMeshCrossingTriangle } from "./IMeshCrossingTriangle";
import { readMeshCrossingTriangles } from "./readMeshCrossingTriangles";

describe("readMeshCrossingTriangles", () => {
  test("copies each indexed triangle with its ordinal, exact box and centre", () => {
    const positions: number[] = [0, 0, 0, 2, 0, 0, 0, 4, 0, 1, 1, 6];
    const triangles: IMeshCrossingTriangle[] = readMeshCrossingTriangles(positions, [0, 1, 2, 3, 2, 1]);
    positions.fill(9);
    assert.deepEqual(triangles, [
      { ordinal: 0, corners: [[0, 0, 0], [2, 0, 0], [0, 4, 0]], low: [0, 0, 0], high: [2, 4, 0], centre: [1, 2, 0] },
      { ordinal: 1, corners: [[1, 1, 6], [0, 4, 0], [2, 0, 0]], low: [0, 0, 0], high: [2, 4, 6], centre: [1, 2, 3] },
    ]);
  });

  test("keeps the centre finite when the box extent overflows", () => {
    const M: number = Number.MAX_VALUE;
    const [triangle] = readMeshCrossingTriangles([-M, 0, 0, M, 0, 0, 0, 0, 0], [0, 1, 2]);
    assert.deepEqual(triangle!.centre, [0, 0, 0]);
  });
});
