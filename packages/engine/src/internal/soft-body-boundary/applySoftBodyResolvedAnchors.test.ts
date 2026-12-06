import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applySoftBodyResolvedAnchors } from "./applySoftBodyResolvedAnchors";

test("overwrites each anchored particle and no other, the last target winning", () => {
  const position: Float64Array = Float64Array.from([1, 1, 1, 2, 2, 2, 3, 3, 3]);
  applySoftBodyResolvedAnchors(position, [
    { particle: 2, position: { x: -1, y: -2, z: -3 } },
    { particle: 0, position: { x: 7, y: 8, z: 9 } },
    { particle: 2, position: { x: 4, y: 5, z: -0 } },
  ]);
  assert.deepEqual(Array.from(position), [7, 8, 9, 2, 2, 2, 4, 5, -0]);
  assert.ok(Object.is(position[8], -0));
});

test("leaves the buffer unchanged without anchors", () => {
  const position: Float64Array = Float64Array.from([1, 2, 3]);
  applySoftBodyResolvedAnchors(position, []);
  assert.deepEqual(Array.from(position), [1, 2, 3]);
});
