import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { summarizePhysicalHullFaces } from "./summarizePhysicalHullFaces";

describe("summarizePhysicalHullFaces", () => {
  // The unit corner tetrahedron and an unused interior point.
  const o = { x: 0, y: 0, z: 0 };
  const a = { x: 1, y: 0, z: 0 };
  const b = { x: 0, y: 1, z: 0 };
  const c = { x: 0, y: 0, z: 1 };
  const p = { x: 0.1, y: 0.1, z: 0.1 };
  const k = 1 / Math.sqrt(3);
  const faces = [
    { normal: { x: 0, y: 0, z: -1 }, offset: 0, loop: [o, b, a] },
    { normal: { x: 0, y: -1, z: 0 }, offset: 0, loop: [o, a, c] },
    { normal: { x: -1, y: 0, z: 0 }, offset: 0, loop: [o, c, b] },
    { normal: { x: k, y: k, z: k }, offset: k, loop: [a, b, c] },
  ];

  test("reduces the used vertices to their mean and bounding radius", () => {
    const hull = summarizePhysicalHullFaces([o, a, b, c, p], faces, [true, true, true, true, false], 1e-9);
    assert.deepEqual(hull.vertices, [o, a, b, c]);
    assert.deepEqual(hull.centre, { x: 0.25, y: 0.25, z: 0.25 });
    // The far corners sit sqrt(0.75^2 + 2 0.25^2) from the mean.
    assert.ok(Math.abs(hull.radius - Math.sqrt(0.6875)) < 1e-15);
    assert.equal(hull.faces, faces);
    assert.equal(hull.tolerance, 1e-9);
    assert.equal(hull.edges?.length, 6);
  });

  test("reads the inscribed depth and the deepest buried point", () => {
    const hull = summarizePhysicalHullFaces([o, a, b, c, p], faces, [true, true, true, true, false], 1e-9);
    // The slanted face is (1 - 3/4) / sqrt 3 from the mean; p lies 0.1 under
    // the three axis faces.
    assert.ok(Math.abs(hull.depth - 0.25 * k) < 1e-15);
    assert.ok(Math.abs(hull.buried - 0.1) < 1e-15);
  });

  test("reads zero depth and burial without faces", () => {
    const hull = summarizePhysicalHullFaces([o, a], [], [true, true], 0);
    assert.equal(hull.depth, 0);
    assert.equal(hull.buried, 0);
    assert.deepEqual(hull.centre, { x: 0.5, y: 0, z: 0 });
  });
});
