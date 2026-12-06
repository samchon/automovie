import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlanarPolygonLocal } from "./preparePlanarPolygonLocal";
import { preparePlanarPolygonWorld } from "./preparePlanarPolygonWorld";

describe("preparePlanarPolygonWorld", () => {
  const frame = { origin: { x: 1, z: 2 }, forward: { x: 0, z: 1 } };

  test("places forward and left coordinates in the world", () => {
    // Forward +z, left +x.
    assert.deepEqual(preparePlanarPolygonWorld(frame)({ x: -1, y: 3 }), { x: 4, z: 1 });
  });

  test("inverts the local frame for a unit forward", () => {
    const diagonal = { origin: { x: -2, z: 0.5 }, forward: { x: 0.6, z: 0.8 } };
    const world = preparePlanarPolygonWorld(diagonal);
    const local = preparePlanarPolygonLocal(diagonal);
    const back = world(local({ x: 3, z: -4 }));
    assert.ok(Math.abs(back.x - 3) <= 1e-12 && Math.abs(back.z + 4) <= 1e-12);
  });
});
