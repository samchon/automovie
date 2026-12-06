import type {
  IAutoMovieMapSurfaceTier,
  IAutoMovieSurfaceCage,
  IAutoMovieSurfaceCoordinate,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mapSurfaceTier } from "./mapSurfaceTier";

/** One regular grid patch named `name`, each corner at its chart coordinate. */
function gridCage(
  columns: number,
  rows: number,
  name: string = "a",
): IAutoMovieSurfaceCage {
  const corners: IAutoMovieSurfaceCage["corners"] = [];
  function at(a: number, b: number): IAutoMovieSurfaceCoordinate {
    return { patch: 0, s: a / columns, t: b / rows };
  }
  for (let j: number = 0; j < rows; ++j)
    for (let i: number = 0; i < columns; ++i)
      corners.push([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
  const cage: Pick<IAutoMovieSurfaceCage, "cage" | "corners" | "patches"> = {
    cage: {
      positions: [],
      faces: corners.map((): number[] => [0, 1, 2, 3]),
      uvs: [],
      uvFaces: [],
    },
    corners,
    patches: [
      {
        name,
        columns,
        rows,
        grid: true,
        faces: corners.map((_: unknown, f: number): number => f),
      },
    ],
  };
  return cage as IAutoMovieSurfaceCage;
}

describe("mapSurfaceTier", () => {
  test("blends the face corners' chart coordinates and finds them on the other tier", () => {
    // Face 1 of a 2 by 1 grid spans s 0.5 to 1; at (0.25, 0.25) it reads
    // s = 0.625, t = 0.25, which a 4 by 2 grid holds at face 2's centre.
    const mapped: IAutoMovieMapSurfaceTier.IResult = mapSurfaceTier({
      from: gridCage(2, 1),
      to: gridCage(4, 2),
      at: { face: 1, corner: null, u: 0.25, v: 0.25 },
    });
    assert.deepEqual(mapped.coordinate, { patch: 0, s: 0.625, t: 0.25 });
    assert.deepEqual(mapped.at, { face: 2, corner: null, u: 0.5, v: 0.5 });
  });

  test("refuses tiers of different networks, a missing face or off-face coordinates", () => {
    assert.throws(
      () =>
        mapSurfaceTier({
          from: gridCage(2, 1),
          to: gridCage(2, 1, "b"),
          at: { face: 0, corner: null, u: 0, v: 0 },
        }),
      /^Error: tiers must come from the same network$/,
    );
    assert.throws(
      () =>
        mapSurfaceTier({
          from: gridCage(2, 1),
          to: gridCage(4, 2),
          at: { face: 9, corner: null, u: 0, v: 0 },
        }),
      /^Error: face 9 is out of range$/,
    );
    for (const [u, v] of [
      [1.5, 0],
      [0, -0.5],
    ])
      assert.throws(
        () =>
          mapSurfaceTier({
            from: gridCage(2, 1),
            to: gridCage(4, 2),
            at: { face: 0, corner: null, u: u!, v: v! },
          }),
        /^Error: face coordinates must lie in 0 to 1$/,
      );
  });
});
