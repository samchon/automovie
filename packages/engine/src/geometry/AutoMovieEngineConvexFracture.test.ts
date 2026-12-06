import {
  AutoMovieEngineConvexFracture,
  AutoMovieEngineGeometry,
} from "@automovie/engine";
import type { IAutoMovieMeshTopology, IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("AutoMovieEngineConvexFracture partitions authored convex bodies into closed cells with conserved measure", (): void => {
  function check(
    shards: readonly AutoMovieEngineConvexFracture.IShard[],
    volumes: readonly number[],
  ): void {
    assert.deepStrictEqual(shards.length, volumes.length, "one shard per site");
    for (const [index, shard] of shards.entries()) {
      const topology: IAutoMovieMeshTopology =
        AutoMovieEngineGeometry.inspectMeshTopology(shard.mesh);
      assert.deepStrictEqual(shard.site, index, "site ordinal retained");
      assert(
        topology.watertight &&
          topology.degenerate === 0 &&
          nclose(topology.volume, volumes[index]!, 1e-12),
        "closed outward volume in cubic metres",
      );
    }
  }

  const corners: IAutoMovieVector3[] = [];
  for (let corner: number = 0; corner < 8; corner++)
    corners.push({ x: corner & 1, y: (corner >> 1) & 1, z: (corner >> 2) & 1 });

  const left: IAutoMovieVector3 = { x: 0.25, y: 0.5, z: 0.5 };
  const right: IAutoMovieVector3 = { x: 0.75, y: 0.5, z: 0.5 };
  const halves: AutoMovieEngineConvexFracture.IShard[] =
    AutoMovieEngineConvexFracture.partition(corners, [left, right]);
  check(halves, [0.5, 0.5]);
  const axis: number = 0;
  assert(
    halves.every((shard: AutoMovieEngineConvexFracture.IShard): boolean => {
      const xs: number[] = shard.mesh.positions.filter(
        (_: number, index: number): boolean => index % 3 === axis,
      );
      return (
        xs.includes(0.5) &&
        xs.every((value: number): boolean =>
          shard.site === 0 ? value <= 0.5 : value >= 0.5,
        )
      );
    }),
    "the x bisector belongs to both closed meshes and separates their interiors",
  );

  const sites: readonly IAutoMovieVector3[] = [
    { x: 0.25, y: 0.25, z: 0.5 },
    { x: 0.75, y: 0.25, z: 0.5 },
    { x: 0.25, y: 0.75, z: 0.5 },
    { x: 0.75, y: 0.75, z: 0.5 },
  ];
  check(
    AutoMovieEngineConvexFracture.partition(corners, [sites[0]!, sites[3]!]),
    [0.5, 0.5],
  );
  const quarters: AutoMovieEngineConvexFracture.IShard[] =
    AutoMovieEngineConvexFracture.partition(corners, sites);
  check(quarters, [0.25, 0.25, 0.25, 0.25]);
  assert.deepStrictEqual(
    AutoMovieEngineConvexFracture.partition(corners, sites),
    quarters,
    "repeated sites and hull replay the same meshes and shard order",
  );
  assert(
    throwsError(() =>
      AutoMovieEngineConvexFracture.partition(corners, [left, left]),
    ),
    "a duplicate site refuses",
  );
  assert(
    throwsError(() =>
      AutoMovieEngineConvexFracture.partition(corners, [
        left,
        { ...right, x: 2 },
      ]),
    ),
    "an outside site refuses",
  );
  assert(
    throwsError(() =>
      AutoMovieEngineConvexFracture.partition(corners, [
        { x: 0.25, y: 0.125, z: 0.5 },
        { x: 0.75, y: 0.875, z: 0.5 },
      ]),
    ),
    "rounding one-sixth and five-sixths cannot push a corner across the cut",
  );
});
