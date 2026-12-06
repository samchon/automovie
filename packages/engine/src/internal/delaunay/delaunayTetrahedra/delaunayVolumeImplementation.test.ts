import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { delaunayVolumeImplementation } from "./delaunayVolumeImplementation";

// The corner tetrahedron of the unit cube: volume 1/6.
const points = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

describe("delaunayVolumeImplementation", () => {
  test("is six times the volume, positive on the right-hand side", () => {
    assert.equal(delaunayVolumeImplementation(points, [0, 1, 2, 3]), 1);
  });

  test("changes sign when two corners swap", () => {
    assert.equal(delaunayVolumeImplementation(points, [1, 0, 2, 3]), -1);
  });

  test("is zero for coplanar corners", () => {
    const flat = [...points.slice(0, 3), { x: 1, y: 1, z: 0 }];
    assert.equal(delaunayVolumeImplementation(flat, [0, 1, 2, 3]), 0);
  });
});
