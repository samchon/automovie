import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { preparePhysicalShapeSupport } from "./preparePhysicalShapeSupport";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("preparePhysicalShapeSupport", () => {
  it("prunes hull vertices on nearby directions while preserving first-vertex ties and abrupt reversals", () => {
    const costs = [64, 128].map((count) => {
      let reads = 0;
      const points = Array.from({ length: count }, (_, i) => {
        const angle = 2 * Math.PI * i / count;
        return { x: Math.cos(angle), y: Math.sin(angle), z: i % 2 };
      });
      const support = preparePhysicalShapeSupport({
        kind: "hull", id: "hull", material: "solid", transform: ORIGIN,
        points: points.map(({ x, y, z }) => ({ get x() { ++reads; return x; }, y, z })),
      });
      for (const [x, y, z] of [[-1,0,0], [0,0,1], [0,0,0], [1,0,0]] as const) {
        const projections = points.map((p) => p.x * x + p.y * y + p.z * z);
        assert.deepEqual(support(ORIGIN, { x, y, z }), points[projections.indexOf(Math.max(...projections))]);
      }
      reads = 0;
      for (let i = 0; i < 16; ++i) {
        const x = Math.cos(i / 256);
        const y = Math.sin(i / 256);
        const projections = points.map((p) => p.x * x + p.y * y);
        assert.deepEqual(support(ORIGIN, { x, y, z: 0 }), points[projections.indexOf(Math.max(...projections))]);
      }
      return reads;
    });
    assert.ok(costs.every((cost) => cost < 16 * 32), JSON.stringify(costs));
  });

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
