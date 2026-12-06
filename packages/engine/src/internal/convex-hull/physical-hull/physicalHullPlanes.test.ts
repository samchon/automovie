import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { physicalHullPlanes } from "./physicalHullPlanes";
import { physicalHullTriangles } from "./physicalHullTriangles";

describe("physicalHullPlanes", () => {
  const cube = [0, 1].flatMap((x: number) =>
    [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
  );
  const extent = Math.sqrt(3);
  const tolerance = 1e-9 * extent;

  test("merges the triangles of each cube face into one four-point face", () => {
    const result = physicalHullPlanes(cube, extent, tolerance, physicalHullTriangles(cube, tolerance), false);
    assert.ok(result !== null);
    assert.equal(result.faces.length, 6);
    for (const face of result.faces) {
      assert.equal(face.loop.length, 4);
      for (const index of face.loop) {
        const p = cube[index]!;
        assert.ok(
          Math.abs(face.normal.x * p.x + face.normal.y * p.y + face.normal.z * p.z - face.offset) <= tolerance,
        );
      }
      // Every corner lies on or behind the face.
      for (const p of cube)
        assert.ok(face.normal.x * p.x + face.normal.y * p.y + face.normal.z * p.z - face.offset <= tolerance);
    }
  });

  test("rereads each plane from its first ascending index triple", () => {
    const result = physicalHullPlanes(cube, extent, tolerance, physicalHullTriangles(cube, tolerance), false);
    assert.ok(result !== null);
    for (let at = 0; at < result.triples.length; at += 3)
      assert.ok(
        result.triples[at]! < result.triples[at + 1]! &&
          result.triples[at + 1]! < result.triples[at + 2]!,
      );
  });

  test("refuses carried triangles whose planes leave a point in front", () => {
    // The corner tetrahedron's slanted face x + y + z = 1 has (1, 1, 1) in front.
    const corner = [cube[0]!, cube[4]!, cube[2]!, cube[1]!];
    const carried = physicalHullTriangles(corner, tolerance).map(
      (index: number) => cube.indexOf(corner[index]!),
    );
    assert.equal(physicalHullPlanes(cube, extent, tolerance, carried, true), null);
  });
});
