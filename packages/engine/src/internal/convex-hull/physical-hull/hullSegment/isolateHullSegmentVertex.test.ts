import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { isolateHullSegmentVertex } from "./isolateHullSegmentVertex";

describe("isolateHullSegmentVertex", () => {
  test("resets the simplex to one vertex of unit weight", () => {
    const p = { w: { x: 1, y: 0, z: 0 }, vertex: 0, end: 0, slot: 0 };
    const q = { w: { x: 0, y: 1, z: 0 }, vertex: 1, end: 1, slot: 1 };
    const out = { size: 2, vertices: [p, p], weights: [0.5, 0.5, 0, 0] };
    isolateHullSegmentVertex(out, q);
    assert.deepEqual([out.size, out.vertices[0], out.weights[0]], [1, q, 1]);
  });
});
