import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { centroidPhysicalStanceSupport } from "./centroidPhysicalStanceSupport";

describe("centroidPhysicalStanceSupport", () => {
  test("is the polygon's area centroid on the floor, either winding", () => {
    const square = [{ x: 0, y: 5, z: 0 }, { x: 2, y: 5, z: 0 }, { x: 2, y: 5, z: 2 }, { x: 0, y: 5, z: 2 }];
    assert.deepEqual(centroidPhysicalStanceSupport(square, 0.1), { x: 1, y: 0.1, z: 1 });
    assert.deepEqual(centroidPhysicalStanceSupport([...square].reverse(), 0.1), { x: 1, y: 0.1, z: 1 });
  });

  test("weights a triangle's vertices equally", () => {
    const c = centroidPhysicalStanceSupport([{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 0, y: 0, z: 3 }], 0);
    assert.ok(Math.abs(c.x - 1) < 1e-15 && Math.abs(c.z - 1) < 1e-15);
  });

  test("falls back to the vertex mean without area", () => {
    const c = centroidPhysicalStanceSupport([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }, { x: 2, y: 0, z: 2 }], 0);
    assert.deepEqual(c, { x: 1, y: 0, z: 1 });
  });
});
