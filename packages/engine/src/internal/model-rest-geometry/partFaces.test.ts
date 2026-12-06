import type { IAutoMoviePropSupportFace, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITriangle } from "./ITriangle";
import { partFaces } from "./partFaces";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function flat(y: number, ...corners: [number, number][]): ITriangle {
  return { normal: UP, offset: y, vertices: corners.map(([x, z]): IAutoMovieVector3 => ({ x, y, z })) };
}

// A unit square at height 1 in two triangles, a triangle at height 2, a triangle just above 1.
function triangles(): ITriangle[] {
  return [
    flat(2, [0, 0], [1, 0], [0, 1]),
    flat(1, [0, 0], [1, 0], [1, 1]),
    flat(1, [0, 0], [1, 1], [0, 1]),
    flat(1.0005, [2, 0], [3, 0], [2, 1]),
  ];
}

function plane(face: IAutoMoviePropSupportFace): [number, number, number] {
  const height = face.height.height;
  assert.equal(height.kind, "plane");
  return height.kind === "plane" ? [height.originHeight, height.slopeX, height.slopeZ] : [NaN, NaN, NaN];
}

function corners(face: IAutoMoviePropSupportFace): string[] {
  return face.polygon.outer.plan.map(({ x, y }) => `${x},${y}`).sort();
}

describe("partFaces", () => {
  test("merges coplanar triangles into one hull per plane, lowest first", () => {
    const faces = partFaces(triangles(), 1e-6);
    assert.equal(faces.length, 3);
    assert.deepEqual(faces.map((face) => plane(face)[0]), [1, 1.0005, 2]);
    assert.deepEqual(corners(faces[0]!), ["0,0", "0,1", "1,0", "1,1"]);
    assert.deepEqual(faces[0]!.polygon.holes, []);
    for (const face of faces) {
      const [, slopeX, slopeZ] = plane(face);
      assert.ok(Math.abs(slopeX) === 0 && Math.abs(slopeZ) === 0);
    }
  });

  test("merges a triangle within the tolerance of a plane into it", () => {
    const faces = partFaces(triangles(), 1e-3);
    assert.equal(faces.length, 2);
    assert.equal(plane(faces[0]!)[0], 1);
    assert.ok(corners(faces[0]!).includes("3,0"));
  });

  test("gives a sloped plane's heights and slopes from its normal", () => {
    // The plane y = 1 + x / 2 has the normal (-1, 2, 0) / sqrt 5 and offset 2 / sqrt 5.
    const n: IAutoMovieVector3 = { x: -1 / Math.sqrt(5), y: 2 / Math.sqrt(5), z: 0 };
    const [face] = partFaces(
      [{ normal: n, offset: 2 / Math.sqrt(5), vertices: [{ x: 0, y: 1, z: 0 }, { x: 2, y: 2, z: 0 }, { x: 0, y: 1, z: 2 }] }],
      1e-9,
    );
    const [origin, slopeX, slopeZ] = plane(face!);
    assert.ok(Math.abs(origin - 1) <= 1e-12 && Math.abs(slopeX - 0.5) <= 1e-12 && Math.abs(slopeZ) === 0);
  });
});
