import type {
  IAutoMovieSubdivisionParameter,
  IAutoMovieSurfaceCage,
  IAutoMovieSurfaceCoordinate,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { locateSurfaceCoordinate } from "./locateSurfaceCoordinate";

/**
 * Patch 0 a regular `columns` by `rows` grid in row-major faces, patch 1 one
 * face after it, each corner at its chart coordinate.
 */
function gridCage(columns: number, rows: number): IAutoMovieSurfaceCage {
  const corners: IAutoMovieSurfaceCage["corners"] = [];
  const faces: number[] = [];
  function at(a: number, b: number): IAutoMovieSurfaceCoordinate {
    return { patch: 0, s: a / columns, t: b / rows };
  }
  for (let j: number = 0; j < rows; ++j)
    for (let i: number = 0; i < columns; ++i) {
      faces.push(corners.length);
      corners.push([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
    }
  const single: number = corners.length;
  corners.push([
    { patch: 1, s: 0, t: 0 },
    { patch: 1, s: 1, t: 0 },
    { patch: 1, s: 1, t: 1 },
    { patch: 1, s: 0, t: 1 },
  ]);
  const cage: Pick<IAutoMovieSurfaceCage, "cage" | "corners" | "patches"> = {
    cage: {
      positions: [],
      faces: corners.map((): number[] => [0, 1, 2, 3]),
      uvs: [],
      uvFaces: [],
    },
    corners,
    patches: [
      { name: "a", columns, rows, grid: true, faces },
      { name: "b", columns: 1, rows: 1, grid: true, faces: [single] },
    ],
  };
  return cage as IAutoMovieSurfaceCage;
}

describe("locateSurfaceCoordinate", () => {
  test("finds the grid face and its local coordinates", () => {
    const at: IAutoMovieSubdivisionParameter = locateSurfaceCoordinate({
      cage: gridCage(2, 2),
      coordinate: { patch: 0, s: 0.75, t: 0.25 },
    });
    assert.deepEqual(at, { face: 1, corner: null, u: 0.5, v: 0.5 });
  });

  test("keeps the far chart edge on the last face", () => {
    assert.deepEqual(
      locateSurfaceCoordinate({
        cage: gridCage(2, 2),
        coordinate: { patch: 0, s: 1, t: 1 },
      }),
      { face: 3, corner: null, u: 1, v: 1 },
    );
    assert.deepEqual(
      locateSurfaceCoordinate({
        cage: gridCage(2, 2),
        coordinate: { patch: 1, s: 0.5, t: 0 },
      }),
      { face: 4, corner: null, u: 0.5, v: 0 },
    );
  });

  test("refuses a missing patch, an off-chart coordinate or a broken grid", () => {
    assert.throws(
      () =>
        locateSurfaceCoordinate({
          cage: gridCage(2, 2),
          coordinate: { patch: 5, s: 0, t: 0 },
        }),
      /^Error: surface coordinate names patch 5, which the cage lacks$/,
    );
    for (const [s, t] of [
      [-0.1, 0],
      [0, 1.1],
    ])
      assert.throws(
        () =>
          locateSurfaceCoordinate({
            cage: gridCage(2, 2),
            coordinate: { patch: 0, s: s!, t: t! },
          }),
        /^Error: surface coordinate s and t must lie in 0 to 1$/,
      );
    const incomplete: IAutoMovieSurfaceCage = gridCage(2, 2);
    incomplete.patches[0]!.faces.pop();
    assert.throws(
      () =>
        locateSurfaceCoordinate({
          cage: incomplete,
          coordinate: { patch: 0, s: 0, t: 0 },
        }),
      /^Error: surface patch has an incomplete regular grid$/,
    );
    const foreign: IAutoMovieSurfaceCage = gridCage(2, 2);
    foreign.patches[0]!.faces[0] = 4;
    assert.throws(
      () =>
        locateSurfaceCoordinate({
          cage: foreign,
          coordinate: { patch: 0, s: 0, t: 0 },
        }),
      /^Error: surface coordinate face 4 belongs to another patch$/,
    );
  });
});
