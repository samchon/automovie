import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieMeshTopology, IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("convex mesh hull finds the cube hull while dropping interior points and rejecting degenerate inputs", (): void => {
  const corners: IAutoMovieVector3[] = [];
  for (let corner: number = 0; corner < 8; ++corner)
    corners.push({ x: corner & 1, y: (corner >> 1) & 1, z: (corner >> 2) & 1 });
  const topology: IAutoMovieMeshTopology = AutoMovieEngineGeometry.inspectMeshTopology(
    AutoMovieEngineGeometry.buildConvexHull([
      ...corners,
      { x: 0.5, y: 0.5, z: 0.5 },
    ]),
  );
  assert.deepStrictEqual(topology.watertight, true, "watertight");
  assert(nclose(topology.volume, 1, 1e-12), "volume");
  assert(
    throwsError(() =>
      AutoMovieEngineGeometry.buildConvexHull([
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 1, z: 0 },
        { x: 0, y: 1, z: 0 },
      ]),
    ),
    "coplanar",
  );
});
