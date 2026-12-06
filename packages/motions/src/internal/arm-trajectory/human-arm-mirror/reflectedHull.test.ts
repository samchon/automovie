import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type { IAutoMoviePhysicalShapeHull, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { reflectedHull } from "./reflectedHull";

const POINTS: IAutoMovieVector3[] = [
  { x: 0.1, y: 0, z: 0 },
  { x: 0.4, y: 0, z: 0 },
  { x: 0.1, y: 0.3, z: 0 },
  { x: 0.1, y: 0, z: 0.2 },
];

function shape(hull: boolean): IAutoMoviePhysicalShapeHull {
  return {
    id: "h",
    material: "m",
    kind: "hull",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: POINTS,
    ...(hull ? { hull: AutoMovieEnginePhysicalHullFaces.build(POINTS) } : {}),
  };
}

describe("reflectedHull", () => {
  test("reflects the points and adds no hull to a shape that carries none", () => {
    assert.deepStrictEqual(reflectedHull(shape(false)), {
      points: POINTS.map((p: IAutoMovieVector3): IAutoMovieVector3 => ({ x: -p.x, y: p.y, z: p.z })),
    });
  });

  test("reflects a carried hull: each face's normal reflects, its offset stays and its loop lies on its plane", () => {
    const source = shape(true).hull!;
    const out = reflectedHull(shape(true)).hull!;
    assert.equal(out.faces.length, source.faces.length);
    out.faces.forEach((face, i: number): void => {
      const n: IAutoMovieVector3 = source.faces[i]!.normal;
      assert.ok(Math.abs(face.normal.x + n.x) < 1e-12 && Math.abs(face.normal.y - n.y) < 1e-12 && Math.abs(face.normal.z - n.z) < 1e-12);
      assert.ok(Math.abs(face.offset - source.faces[i]!.offset) < 1e-12);
      for (const p of face.loop)
        assert.ok(Math.abs(face.normal.x * p.x + face.normal.y * p.y + face.normal.z * p.z - face.offset) < 1e-12);
    });
  });
});
