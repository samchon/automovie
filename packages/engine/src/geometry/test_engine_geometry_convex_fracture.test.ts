import {
  AutoMovieEngineConvexFracture,
  AutoMovieEngineGeometry,
} from "@automovie/engine";
import type {
  IAutoMovieMeshTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose, throwsError } from "../../../../test/src/features/internal/predicates";

/**
 * Partition a convex stage prop into deterministic closed shards.
 *
 * Scenarios:
 * 1. Opposite sites divide the unit cube into two half cubes or diagonal
 *    half prisms depending on the direction of the bisector.
 * 2. Four equidistant horizontal sites produce four quarter cubes without
 *    discarding an equal-distance neighbor.
 * 3. Duplicate and outside sites refuse, as does a cut whose rounded corner
 *    would cross its original bisector.
 */
export function test_engine_geometry_convex_fracture(): void {
  const corners: IAutoMovieVector3[] = [];
  for (let corner: number = 0; corner < 8; corner++)
    corners.push({ x: corner & 1, y: (corner >> 1) & 1, z: (corner >> 2) & 1 });

  const left: IAutoMovieVector3 = { x: 0.25, y: 0.5, z: 0.5 };
  const right: IAutoMovieVector3 = { x: 0.75, y: 0.5, z: 0.5 };
  const halves: AutoMovieEngineConvexFracture.IShard[] =
    AutoMovieEngineConvexFracture.partition(corners, [left, right]);
  check(halves, [0.5, 0.5]);
  const axis: number = 0;
  TestValidator.predicate(
    "the x bisector belongs to both closed meshes and separates their interiors",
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
  TestValidator.equals(
    "repeated sites and hull replay the same meshes and shard order",
    AutoMovieEngineConvexFracture.partition(corners, sites),
    quarters,
  );
  TestValidator.predicate(
    "a duplicate site refuses",
    throwsError(() =>
      AutoMovieEngineConvexFracture.partition(corners, [left, left]),
    ),
  );
  TestValidator.predicate(
    "an outside site refuses",
    throwsError(() =>
      AutoMovieEngineConvexFracture.partition(corners, [
        left,
        { ...right, x: 2 },
      ]),
    ),
  );
  TestValidator.predicate(
    "rounding one-sixth and five-sixths cannot push a corner across the cut",
    throwsError(() =>
      AutoMovieEngineConvexFracture.partition(corners, [
        { x: 0.25, y: 0.125, z: 0.5 },
        { x: 0.75, y: 0.875, z: 0.5 },
      ]),
    ),
  );
}

function check(
  shards: readonly AutoMovieEngineConvexFracture.IShard[],
  volumes: readonly number[],
): void {
  TestValidator.equals("one shard per site", shards.length, volumes.length);
  for (const [index, shard] of shards.entries()) {
    const topology: IAutoMovieMeshTopology =
      AutoMovieEngineGeometry.inspectMeshTopology(shard.mesh);
    TestValidator.equals("site ordinal retained", shard.site, index);
    TestValidator.predicate(
      "closed outward volume in cubic metres",
      topology.watertight &&
        topology.degenerate === 0 &&
        nclose(topology.volume, volumes[index]!, 1e-12),
    );
  }
}
