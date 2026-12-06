import type { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingPartTriangles } from "./drawingPartTriangles";

const MODEL = { id: "m" } as IAutoMovieModel;
const part = (positions: number[], indices: number[] | null, transform: object | null = null): IAutoMovieModelPart =>
  ({
    id: "p",
    geometry: { type: "mesh", mesh: { positions, normals: null, uvs: null, indices, skin: null } },
    transform,
  }) as unknown as IAutoMovieModelPart;
const TRIANGLE: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];

void test("reads unindexed positions as consecutive triangles", (): void => {
  assert.deepEqual(drawingPartTriangles(MODEL, part(TRIANGLE, null)), [
    { a: { x: 0, y: 0, z: 0 }, b: { x: 1, y: 0, z: 0 }, c: { x: 0, y: 1, z: 0 } },
  ]);
});

void test("follows the indices and places the corners by the part transform", (): void => {
  const moved = { translation: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
  assert.deepEqual(drawingPartTriangles(MODEL, part(TRIANGLE, [2, 1, 0], moved)), [
    { a: { x: 0, y: 1, z: 2 }, b: { x: 1, y: 0, z: 2 }, c: { x: 0, y: 0, z: 2 } },
  ]);
});

void test("refuses positions, indices or an index that do not form triangles", (): void => {
  assert.throws(() => drawingPartTriangles(MODEL, part([0, 0, 0, 1], null)), /model "m" part "p" has 4 position scalars, which is not a multiple of 3/);
  assert.throws(() => drawingPartTriangles(MODEL, part(TRIANGLE, [0, 1])), /model "m" part "p" has 2 indices, which is not a multiple of 3/);
  assert.throws(() => drawingPartTriangles(MODEL, part(TRIANGLE, [0, 1, 5])), /model "m" part "p" index 5 is outside its 3 vertices/);
});
