import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSwingReach } from "./preparePhysicalStanceSwingReach";

describe("preparePhysicalStanceSwingReach", () => {
  const square = [
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0, z: -1 },
    { x: 1, y: 0, z: 1 },
    { x: -1, y: 0, z: 1 },
  ];
  const origin = { x: 0, y: 0, z: 0 };

  test("runs from a point to the first edge along a direction", () => {
    const reach = preparePhysicalStanceSwingReach(square);
    assert.equal(reach(origin, { x: 3, y: 7, z: 0 }), 1);
    assert.equal(reach({ x: 0.5, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), 0.5);
    assert.ok(Math.abs(reach(origin, { x: 1, y: 0, z: 1 }) - Math.SQRT2) < 1e-15);
  });

  test("orients the edges outward for either winding", () => {
    const reach = preparePhysicalStanceSwingReach([...square].reverse());
    assert.equal(reach({ x: 0, y: 0, z: 0.25 }, { x: 0, y: 0, z: 1 }), 0.75);
  });

  test("has no reach outside, without a direction or without an area", () => {
    const reach = preparePhysicalStanceSwingReach(square);
    assert.equal(reach({ x: 2, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }), 0);
    assert.equal(reach(origin, { x: 0, y: 1, z: 0 }), 0);
    assert.equal(preparePhysicalStanceSwingReach(square.slice(0, 2))(origin, { x: 1, y: 0, z: 0 }), 0);
  });
});
