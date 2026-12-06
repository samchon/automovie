import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieMesh, IAutoMovieMeshWinding } from "@automovie/interface";

import { outwardBoxMesh } from "../../../../tooling/test-runner/src/support/engine/outwardBoxMesh";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("mesh winding distinguishes closed, open, mirrored, overlapping and degenerate components", (): void => {
  function close(a: number, b: number): boolean {
    return Math.abs(a - b) <= 1e-12;
  }
  const cube: IAutoMovieMesh = outwardBoxMesh(
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 1, z: 1 },
  );
  const closed = AutoMovieEngineGeometry.createMeshWindingQuery(cube);

  const centre: IAutoMovieMeshWinding = closed([0.5, 0.5, 0.5]);
  assert(
    close(centre.winding, 1) && centre.inside && !centre.surface,
    "centre",
  );
  const beside: IAutoMovieMeshWinding = closed([2, 0.5, 0.5]);
  assert(
    close(beside.winding, 0) && !beside.inside && !beside.surface,
    "beside",
  );

  const open = AutoMovieEngineGeometry.createMeshWindingQuery({
    ...cube,
    indices: cube.indices!.slice(0, 30),
  });
  const held: IAutoMovieMeshWinding = open([0.5, 0.5, 0.5]);
  assert(close(held.winding, 5 / 6) && held.inside, "held");
  const above: IAutoMovieMeshWinding = open([0.5, 0.5, 1.5]);
  assert(
    close(Math.abs(above.winding), 1 / 6) && !above.inside,
    "above the hole",
  );

  const shifted: IAutoMovieMesh = outwardBoxMesh(
    { x: 0.5, y: 0, z: 0 },
    { x: 1.5, y: 1, z: 1 },
  );
  const pair = AutoMovieEngineGeometry.createMeshWindingQuery({
    ...cube,
    positions: [...cube.positions, ...shifted.positions],
    indices: [
      ...cube.indices!,
      ...shifted.indices!.map((i: number): number => i + 8),
    ],
  });
  assert.deepStrictEqual(
    [
      pair([0.75, 0.5, 0.5]).winding,
      pair([0.25, 0.5, 0.5]).winding,
      pair([2, 0.5, 0.5]).winding,
    ].map((w: number): number => Math.round(w * 1e9) / 1e9),
    [2, 1, 0],
    "overlap",
  );

  const reversed: IAutoMovieMeshWinding =
    AutoMovieEngineGeometry.createMeshWindingQuery({
      ...cube,
      indices: cube.indices!.map(
        (_: number, at: number): number =>
          cube.indices![at - (at % 3) + (2 - (at % 3))]!,
      ),
    })([0.5, 0.5, 0.5]);
  assert(close(reversed.winding, -1) && reversed.inside, "reversed");

  const top: IAutoMovieMeshWinding = closed([0.5, 0.5, 1]);
  assert(top.surface && !top.inside, "on the face");

  const flat: IAutoMovieMeshWinding =
    AutoMovieEngineGeometry.createMeshWindingQuery({
      ...cube,
      indices: [...cube.indices!, 0, 0, 7],
    })([0.5, 0.5, 0.5]);
  assert(close(flat.winding, 1) && flat.inside, "zero area");
});
