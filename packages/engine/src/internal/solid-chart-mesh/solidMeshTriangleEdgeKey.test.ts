import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { solidMeshTriangleEdgeKey } from "./solidMeshTriangleEdgeKey";

describe("solidMeshTriangleEdgeKey", () => {
  const triangle = { vertices: [3, 1, 5] as [number, number, number], lifts: [0, 1, 1] as [number, number, number] };

  test("keys each side from its corner to the next with the relative turn", () => {
    assert.equal(solidMeshTriangleEdgeKey(triangle, 0), "1/3/-1");
    assert.equal(solidMeshTriangleEdgeKey(triangle, 1), "1/5/0");
    assert.equal(solidMeshTriangleEdgeKey(triangle, 2), "3/5/1");
  });

  test("keys a shared side the same from the neighbour that walks it the other way", () => {
    // The neighbour walks 1 -> 3 and drops one cover turn on the way.
    const neighbour = { vertices: [1, 3, 7] as [number, number, number], lifts: [1, 0, 0] as [number, number, number] };
    assert.equal(solidMeshTriangleEdgeKey(neighbour, 0), solidMeshTriangleEdgeKey(triangle, 0));
  });

  test("tells sides apart by their cover turn", () => {
    const covered = { vertices: [3, 1, 5] as [number, number, number], lifts: [0, 0, 1] as [number, number, number] };
    assert.equal(solidMeshTriangleEdgeKey(covered, 0), "1/3/0");
  });
});
