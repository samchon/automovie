import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { adjacentFloat64 } from "../../binary64/binary64Operations/adjacentFloat64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { prepareDelaunayCircumscribesImplementation } from "./prepareDelaunayCircumscribesImplementation";

// The corner tetrahedron of the unit cube lies on the cube's circumsphere:
// centre (1/2, 1/2, 1/2), radius sqrt(3) / 2.
const points = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

describe("prepareDelaunayCircumscribesImplementation", () => {
  const inside = prepareDelaunayCircumscribesImplementation(points, [0, 1, 2, 3]);

  test("admits points strictly inside the circumsphere", () => {
    assert.equal(inside({ x: 0.5, y: 0.5, z: 0.5 }), true);
    assert.equal(inside({ x: 1.2, y: 0.5, z: 0.5 }), true);
  });

  test("refuses the sphere itself and points outside", () => {
    // (1, 1, 1) is the cube's far corner, on the sphere.
    assert.equal(inside({ x: 1, y: 1, z: 1 }), false);
    assert.equal(inside({ x: 2, y: 0, z: 0 }), false);
  });

  test("refuses every point for a flat tetrahedron", () => {
    const flat = [...points.slice(0, 3), { x: 1, y: 1, z: 0 }];
    const none = prepareDelaunayCircumscribesImplementation(flat, [0, 1, 2, 3]);
    assert.equal(none({ x: 0.5, y: 0.5, z: 0 }), false);
  });

  test("classifies interior, cospherical, adjacent, and exterior points at 2^-250 scale in both orientations", () => {
    const s: number = powerOfTwo(-250);
    const scaled = points.map((p) => ({ x: p.x * s, y: p.y * s, z: p.z * s }));
    const pos = prepareDelaunayCircumscribesImplementation(scaled, [0, 1, 2, 3]);
    const neg = prepareDelaunayCircumscribesImplementation(scaled, [1, 0, 2, 3]);
    for (const check of [pos, neg]) {
      assert.equal(check({ x: s / 4, y: s / 4, z: s / 4 }), true);
      assert.equal(check({ x: s, y: s, z: s }), false);
      assert.equal(check({ x: adjacentFloat64(s, false), y: s, z: s }), true);
      assert.equal(check({ x: adjacentFloat64(s, true), y: s, z: s }), false);
      assert.equal(check({ x: 2 * s, y: 0, z: 0 }), false);
    }
  });
});
