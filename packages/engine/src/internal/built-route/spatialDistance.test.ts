import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { spatialDistance } from "./spatialDistance";

test("measures the 3-4-12 diagonal as 13 either way", () => {
  assert.equal(spatialDistance({ x: 1, y: 2, z: 3 }, { x: 4, y: 6, z: 15 }), 13);
  assert.equal(spatialDistance({ x: 4, y: 6, z: 15 }, { x: 1, y: 2, z: 3 }), 13);
  assert.equal(spatialDistance({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 }), 0);
});
