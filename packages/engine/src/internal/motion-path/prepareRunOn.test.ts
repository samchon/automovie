import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRunOn } from "./prepareRunOn";

describe("prepareRunOn", () => {
  const end = {
    distance: 10,
    point: { x: 1, y: 0, z: 2 },
    tangent: { x: 0.6, y: 0, z: 0.8 },
    rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
    curvature: { x: 0.3, y: 0, z: 0 },
  };

  test("continues on the end tangent by the distance past it, without curvature", () => {
    const sample = prepareRunOn(end)(12.5);
    assert.equal(sample.distance, 12.5);
    assert.ok(Math.abs(sample.point.x - 2.5) < 1e-15 && Math.abs(sample.point.z - 4) < 1e-15);
    assert.deepEqual(sample.curvature, { x: 0, y: 0, z: 0 });
    assert.deepEqual(sample.rotation, end.rotation);
  });

  test("runs back before a start and copies the tangent and rotation", () => {
    const sample = prepareRunOn(end)(5);
    assert.ok(Math.abs(sample.point.x + 2) < 1e-15 && Math.abs(sample.point.z + 2) < 1e-15);
    assert.notEqual(sample.tangent, end.tangent);
    assert.notEqual(sample.rotation, end.rotation);
  });
});
