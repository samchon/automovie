import {
  AutoMovieEnginePhysicalFootstepAdjustor,
  AutoMovieEnginePhysicalPlanarPolygon as Polygon,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * The footstep adjustor moves a footstep into a capture region only when its
 * touchdown outline, shrunk to half about the footstep, misses the region, and
 * then to the region's boundary point nearest a point ten metres beyond the
 * region's centroid away from the support (IHMC 201903 `FootstepAdjustor`
 * l.68-166).
 *
 * Scenarios, the region the square [1, 2] x [-0.5, 0.5] and the support's
 * centroid at (-1, 0):
 *
 * 1. A footstep at the origin with a 0.2 m square outline misses the region and
 *    moves to (2, 0), the region's far edge along the line from the support
 *    through its centroid.
 * 2. A footstep at (0.97, 0), its half outline reaching x = 1.02 into the region,
 *    stays.
 * 3. A footstep at (0.93, 0), whose full outline reaches x = 1.03 into the region
 *    but whose half outline ends at x = 0.98, moves.
 * 4. An empty region moves nothing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States when the half-size touchdown outline overlaps a capture region and when a missed step moves to its far edge.
 * @evidence contracts/development/testing.md#behavioral-verification Adjusts a 0.2 m step outline against a fixed square for offsets at zero, 0.97 m and 0.93 m, plus an empty region.
 * @evidence contracts/development/testing.md#independent-expectations Half-outlines extend to x = 1.02 or 0.98, so only the first overlaps [1, 2]. A missed step moves to the known far edge x = 2.
 */
export function test_engine_physics_physical_footstep_adjustor(): void {
  const region: Polygon.IPoint[] = Polygon.hull([
    { x: 1, y: -0.5 },
    { x: 2, y: -0.5 },
    { x: 2, y: 0.5 },
    { x: 1, y: 0.5 },
  ]);
  function outline(x: number): Polygon.IPoint[] {
    return Polygon.hull([
      { x: x - 0.1, y: -0.1 },
      { x: x + 0.1, y: -0.1 },
      { x: x + 0.1, y: 0.1 },
      { x: x - 0.1, y: 0.1 },
    ]);
  }
  function adjust(
    x: number,
    within: readonly Polygon.IPoint[] = region,
  ): AutoMovieEnginePhysicalFootstepAdjustor.IResult {
    return AutoMovieEnginePhysicalFootstepAdjustor.prepareAdjust({
      support: { x: -1, y: 0 },
      region: within,
    })({
      position: { x, y: 0 },
      outline: outline(x),
    });
  }

  const moved: AutoMovieEnginePhysicalFootstepAdjustor.IResult = adjust(0);
  TestValidator.predicate(
    "far edge",
    moved.adjusted &&
      nclose(moved.position.x, 2, PhysicalTolerance.ACCUMULATED) &&
      nclose(moved.position.y, 0, PhysicalTolerance.ACCUMULATED),
  );
  TestValidator.equals("overlapping stays", adjust(0.97).adjusted, false);
  TestValidator.equals("half outline misses", adjust(0.93).adjusted, true);
  TestValidator.equals("empty region", adjust(0, []), {
    position: { x: 0, y: 0 },
    adjusted: false,
  });
}
