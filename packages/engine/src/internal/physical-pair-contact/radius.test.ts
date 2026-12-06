import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { radius } from "./radius";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("radius", () => {
  it("reads a round shape's ball radius and zero for a polytope", () => {
    assert.equal(radius({ kind: "capsule", id: "c", material: "solid", radius: 0.25, halfLength: 1, transform: ORIGIN }), 0.25);
    assert.equal(radius({ kind: "box", id: "b", material: "solid", halfExtents: { x: 1, y: 1, z: 1 }, transform: ORIGIN }), 0);
  });
});
