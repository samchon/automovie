import {
  AutoMovieEngineMath,
  AutoMovieEngineNavigationMesh,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { navigationMeshFixture } from "../../../../tooling/test-runner/src/support/engine/space/navigationMeshFixture";

/**
 * Walking clearance includes both closed strips along their common X boundary.
 *
 * Scenarios:
 * 1. Together the two strips cover a vertical segment in either direction.
 * 2. Moving one representable X value into either strip leaves part blocked.
 * 3. Opposite finite extrema produce an overflowing segment step with no walk.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared strip boundary, its neighbors and an overflowing segment step.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public walking clearance query on the seam, its adjacent values and an unwalkable chord.
 * @evidence contracts/development/testing.md#independent-expectations Radius 1 expands the two obstacles to meet at x = 9 and z = 5. The west strip admits z from 5 to 9 and the east strip admits z from 1 to 5.
 */
export function test_engine_space_navigation_mesh_clear_shared_strip(): void {
  const { point, rectangle } = navigationMeshFixture;
  const mesh = AutoMovieEngineNavigationMesh.prepare({
    area: {
      outer: AutoMovieEngineSpace.footprintRing(rectangle(0, 0, 20, 10)),
      holes: [],
    },
    radius: 1,
    height: 2,
    obstacles: [
      { footprint: rectangle(4, 0, 8, 4) },
      { footprint: rectangle(10, 6, 14, 10) },
    ],
  });
  if (!mesh.success) throw new Error(mesh.fix);
  const seam: number = 9;
  for (const x of [
    AutoMovieEngineMath.adjacentFloat64(seam, false),
    seam,
    AutoMovieEngineMath.adjacentFloat64(seam, true),
  ]) {
    const near: IAutoMovieVector3 = point(x, 2);
    const far: IAutoMovieVector3 = point(x, 8);
    TestValidator.equals(
      `closed strips at x = ${x}`,
      [mesh.value.clear(near, far), mesh.value.clear(far, near)],
      [x === seam, x === seam],
    );
  }
  TestValidator.equals(
    "overflowing segment step stays blocked",
    mesh.value.clear(point(-Number.MAX_VALUE, 5), point(Number.MAX_VALUE, 5)),
    false,
  );
}
