import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalShapeCore } from "./physicalShapeCore";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("physicalShapeCore", () => {
  it("reads a sphere's centre and a capsule's axis ends", () => {
    assert.deepEqual(physicalShapeCore({ kind: "sphere", id: "s", material: "solid", radius: 1, transform: ORIGIN }), [
      { x: 0, y: 0, z: 0 },
    ]);
    assert.deepEqual(
      physicalShapeCore({ kind: "capsule", id: "c", material: "solid", radius: 1, halfLength: 2, transform: ORIGIN }),
      [
        { x: 0, y: -2, z: 0 },
        { x: 0, y: 2, z: 0 },
      ],
    );
  });

  it("reads a box's eight corners and a hull's own points", () => {
    const corners = physicalShapeCore({
      kind: "box",
      id: "b",
      material: "solid",
      halfExtents: { x: 1, y: 2, z: 3 },
      transform: ORIGIN,
    });
    assert.equal(corners.length, 8);
    assert.equal(new Set(corners.map((p) => `${p.x},${p.y},${p.z}`)).size, 8);
    for (const p of corners) assert.deepEqual([Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)], [1, 2, 3]);
    const points = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
    assert.equal(physicalShapeCore({ kind: "hull", id: "h", material: "solid", points, transform: ORIGIN }), points);
  });
});
