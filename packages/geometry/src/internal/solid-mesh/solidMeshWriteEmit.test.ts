import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { solidMeshCreate } from "./solidMeshCreate";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

const solidMeshWriteEmit = AutoMovieGeometrySolidMeshOperations.solidMeshWriteEmit;

function square(): IAutoMovieSolidMesh.IMesh {
  const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
  mesh.positions.push(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 2, 0, 0);
  return mesh;
}

describe("solidMeshWriteEmit", (): void => {
  test("a numeric sign keeps or reverses every triangle", (): void => {
    const kept: IAutoMovieSolidMesh.IMesh = square();
    solidMeshWriteEmit(kept, [[0, 1, 2], [0, 2, 3]], 1);
    assert.deepEqual(kept.indices, [0, 1, 2, 0, 2, 3]);
    const flipped: IAutoMovieSolidMesh.IMesh = square();
    solidMeshWriteEmit(flipped, [[0, 1, 2], [0, 2, 3]], -1);
    assert.deepEqual(flipped.indices, [0, 2, 1, 0, 3, 2]);
  });

  test("a facing reader orients by the largest triangle", (): void => {
    // Triangle 1 is twice the area of triangle 0 and faces +z.
    const triangles: [number, number, number][] = [[0, 1, 2], [0, 4, 2]];
    const asked: number[] = [];
    const down = (t: number): AutoMovieVector3Tuple => {
      asked.push(t);
      return [0, 0, -1];
    };
    const mesh: IAutoMovieSolidMesh.IMesh = square();
    solidMeshWriteEmit(mesh, triangles, down);
    assert.deepEqual(asked, [1]);
    assert.deepEqual(mesh.indices, [0, 2, 1, 0, 2, 4]);
    const up: IAutoMovieSolidMesh.IMesh = square();
    solidMeshWriteEmit(up, triangles, (): AutoMovieVector3Tuple => [0, 0, 1]);
    assert.deepEqual(up.indices, [0, 1, 2, 0, 4, 2]);
  });

  test("degenerate triangles keep their order without consulting the reader", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = square();
    let asked: boolean = false;
    solidMeshWriteEmit(mesh, [[0, 1, 4]], (): AutoMovieVector3Tuple => {
      asked = true;
      return [0, 0, -1];
    });
    assert.equal(asked, false);
    assert.deepEqual(mesh.indices, [0, 1, 4]);
  });
});
