import type { IAutoMoviePhysicalHullFaces } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { mirrorPhysicalHullFaces } from "./mirrorPhysicalHullFaces";

describe("mirrorPhysicalHullFaces", () => {
  // The box [1, 2] x [0, 1] x [0, 3] and its reflection across x = 0.
  const source = [1, 2].flatMap((x: number) =>
    [0, 1].flatMap((y: number) => [0, 3].map((z: number) => ({ x, y, z }))),
  );
  const reflected = source.map(({ x, y, z }) => ({ x: -x, y, z }));
  const counterClockwise = (face: IAutoMoviePhysicalHullFaces.IFace): boolean => {
    const [a, b, c] = face.loop;
    const u = { x: b!.x - a!.x, y: b!.y - a!.y, z: b!.z - a!.z };
    const v = { x: c!.x - b!.x, y: c!.y - b!.y, z: c!.z - b!.z };
    return (
      (u.y * v.z - u.z * v.y) * face.normal.x +
        (u.z * v.x - u.x * v.z) * face.normal.y +
        (u.x * v.y - u.y * v.x) * face.normal.z >
      0
    );
  };

  test("reflects each normal and keeps face order and offsets", () => {
    const hull = buildPhysicalHullFaces(source);
    const mirrored = mirrorPhysicalHullFaces(reflected, hull);
    assert.equal(mirrored.faces.length, hull.faces.length);
    mirrored.faces.forEach((face, index: number) => {
      const original = hull.faces[index]!;
      assert.ok(Object.is(face.normal.x, -original.normal.x));
      assert.equal(face.normal.y, original.normal.y);
      assert.equal(face.normal.z, original.normal.z);
      assert.equal(face.offset, original.offset);
    });
    assert.equal(mirrored.tolerance, hull.tolerance);
  });

  test("orders every loop again on the reflected points", () => {
    const mirrored = mirrorPhysicalHullFaces(reflected, buildPhysicalHullFaces(source));
    for (const face of mirrored.faces) {
      assert.equal(face.loop.length, 4);
      assert.ok(counterClockwise(face));
      for (const vertex of face.loop) assert.ok(reflected.includes(vertex));
    }
  });

  test("summarizes the reflected hull", () => {
    const mirrored = mirrorPhysicalHullFaces(reflected, buildPhysicalHullFaces(source));
    assert.equal(mirrored.vertices.length, 8);
    assert.deepEqual(mirrored.centre, { x: -1.5, y: 0.5, z: 1.5 });
    assert.ok(Math.abs(mirrored.depth - 0.5) < 1e-12);
  });
});
