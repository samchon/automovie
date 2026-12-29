import assert from "node:assert/strict";
import { test } from "vitest";

import { landFromLoftEdges } from "./landFromLoftEdges";
import { prepareLoftGraph } from "./prepareLoftGraph";

test("a stalled normal samples its own fan once per share and keeps the closest reachable sheet", () => {
  const positions = Float64Array.of(0, 0, 0, 4, 0, 0, 0, 2, 0, -3, 0, 0, 0, 0, 8);
  const before = positions.slice();
  const indices = Uint32Array.of(0, 1, 2, 0, 2, 3);
  const graph = prepareLoftGraph(indices, new Int32Array(5), 5);
  let calls = 0;
  const found = landFromLoftEdges(0, graph, indices, positions, (id, point) => {
    ++calls;
    assert.equal(id, 0);
    return { point, landed: Math.abs(point[0]) >= 0.75 };
  });
  assert.deepEqual(found?.point, [-0.75, 0, 0]);
  assert.equal(calls, 6);
  assert.equal(landFromLoftEdges(0, graph, indices, positions, (_, point) => ({ point, landed: false })), undefined);
  assert.deepEqual(positions, before);
});
