import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlanarPolygonLocal } from "./preparePlanarPolygonLocal";

describe("preparePlanarPolygonLocal", () => {
  // Forward +z makes left (forward.z, -forward.x) = +x.
  const local = preparePlanarPolygonLocal({ origin: { x: 1, z: 2 }, forward: { x: 0, z: 1 } });

  test("reads forward and left from the frame origin", () => {
    assert.deepEqual(local({ x: 4, z: 1 }), { x: -1, y: 3 });
    assert.deepEqual(local({ x: 1, z: 5 }), { x: 3, y: 0 });
  });

  test("puts the origin at zero", () => {
    assert.deepEqual(local({ x: 1, z: 2 }), { x: 0, y: 0 });
  });
});
