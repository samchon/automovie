import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readSupportingPhysicalHullPlane } from "./readSupportingPhysicalHullPlane";

describe("readSupportingPhysicalHullPlane", () => {
  // The unit corner tetrahedron O, X, Y, Z.
  const tetrahedron = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];

  test("orients a supporting plane away from the other points", () => {
    const base = readSupportingPhysicalHullPlane(tetrahedron, 0, 1, 2, 1e-9, 1e-9)!;
    assert.deepEqual(base.triple, [0, 1, 2]);
    assert.equal(base.normal.z, -1);
    assert.equal(Math.abs(base.normal.x) + Math.abs(base.normal.y), 0);
    assert.deepEqual(base.member, [true, true, true, false]);
    assert.equal(base.covering, false);
    // The slanted face x + y + z = 1, normal (1, 1, 1) / √3.
    const slant = readSupportingPhysicalHullPlane(tetrahedron, 1, 2, 3, 1e-9, 1e-9)!;
    assert.ok(Math.abs(slant.normal.x - 1 / Math.sqrt(3)) <= 1e-15, `${slant.normal.x}`);
    assert.ok(Math.abs(slant.offset - 1 / Math.sqrt(3)) <= 1e-15, `${slant.offset}`);
    assert.deepEqual(slant.member, [false, true, true, true]);
  });

  test("marks a plane covering points beyond its triple", () => {
    const plane = readSupportingPhysicalHullPlane([...tetrahedron, { x: 1, y: 1, z: 0 }], 0, 1, 2, 1e-9, 1e-9)!;
    assert.deepEqual(plane.member, [true, true, true, false, true]);
    assert.equal(plane.covering, true);
  });

  test("refuses collinear, cutting and flat triples", () => {
    assert.equal(readSupportingPhysicalHullPlane([...tetrahedron, { x: 2, y: 0, z: 0 }], 0, 1, 4, 1e-9, 1e-9), null);
    // The plane y = z puts Y and Z on opposite sides.
    assert.equal(readSupportingPhysicalHullPlane([...tetrahedron, { x: 0, y: 1, z: 1 }], 0, 1, 4, 1e-9, 1e-9), null);
    assert.equal(readSupportingPhysicalHullPlane(tetrahedron.slice(0, 3), 0, 1, 2, 1e-9, 1e-9), null);
  });
});
