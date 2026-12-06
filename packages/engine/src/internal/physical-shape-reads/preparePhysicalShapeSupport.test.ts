import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapeSupport } from "./preparePhysicalShapeSupport";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("preparePhysicalShapeSupport", () => {
  it("returns a placed box's farthest corner along a direction", () => {
    const support = preparePhysicalShapeSupport({
      kind: "box",
      id: "box",
      material: "solid",
      halfExtents: { x: 1, y: 2, z: 3 },
      transform: ORIGIN,
    });
    assert.deepEqual(support({ ...ORIGIN, position: { x: 10, y: 0, z: 0 } }, { x: 1, y: -1, z: 1 }), {
      x: 11,
      y: -2,
      z: 3,
    });
  });

  it("returns a placed sphere's surface point along a unit direction", () => {
    const support = preparePhysicalShapeSupport({
      kind: "sphere",
      id: "sphere",
      material: "solid",
      radius: 0.5,
      transform: ORIGIN,
    });
    const point = support({ ...ORIGIN, position: { x: 0, y: 1, z: 0 } }, { x: 0, y: -1, z: 0 });
    for (const [actual, expected] of [[point.x, 0], [point.y, 0.5], [point.z, 0]] as const)
      assert.ok(Math.abs(actual - expected) <= 1e-15, `${actual} vs ${expected}`);
  });
});
