import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieEnginePhysicalOneStepCaptureRegion as Region,
  AutoMovieEnginePhysicalPlanarPolygon as Polygon,
} from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

describe("AutoMovieEnginePhysicalOneStepCaptureRegion", (): void => {
  /**
   * The one-step capture region is IHMC 201903's
   * (`OneStepCaptureRegionCalculator` l.102-235): the reachable fan of a support
   * foot toward the swing side, and the points where a step lands with the
   * capture point, diverging about the foot's extreme centres of pressure for the
   * swing time left, inside it (Koolen et al. 2012, Part 2).
   *
   * Scenarios, a left support foot 0.2 x 0.1 m about its sole's origin, a 0.1 m
   * foot width, a 0.6 m range and omega 3.2 per second:
   *
   * 1. The reachable fan lies right of the foot, y <= -0.05, within the range.
   * 2. With the capture point inside the foot the region is the reachable fan.
   * 3. With no time left and the capture point at (0, -0.15), the capture point
   *    itself is on the region and the foot's centre is not.
   * 4. With 0.2 s left and the capture point at (0.05, -0.12), below the foot, the
   *    predicted capture point from each corner it sees, cop + (xi - cop)
   *    e^(omega t), lies on the region.
   * 5. With 0.5 s left and the capture point at (0, -0.5) every prediction is out of
   *    reach: the region is empty and its area zero.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Defines the reachable swing-side fan and its intersection with capture predictions over remaining swing time.
   * @evidence contracts/development/testing.md#behavioral-verification Builds a region on a rectangular left foot for capture inside, instantaneous placement, visible corner predictions and a divergent unreachable point.
   * @evidence contracts/development/testing.md#independent-expectations The 0.6 m reach and side limit y ≤ -0.05 bound the fan. cop + (ξ − cop)e^(ωt) predicts each visible corner, and no reachable points gives zero area.
   */
  test("the one-step capture region is IHMC 201903's (`OneStepCaptureRegionCalculator` l.102-235)", (): void => {
    const foot: Polygon.IPoint[] = Polygon.hull([
      { x: -0.1, y: -0.05 },
      { x: 0.1, y: -0.05 },
      { x: 0.1, y: 0.05 },
      { x: -0.1, y: 0.05 },
    ]);
    const omega: number = 3.2;
    function region(
      capture: Polygon.IPoint,
      remaining: number,
    ): Polygon.IPoint[] {
      return Region.prepareCompute({
        support: "left",
        footWidth: 0.1,
        range: 0.6,
      })(foot)({ remaining, capture, omega });
    }
    function on(polygon: readonly Polygon.IPoint[], p: Polygon.IPoint): boolean {
      return (
        Polygon.prepareSignedDistance(polygon)(p) <= PhysicalTolerance.ACCUMULATED
      );
    }

    // 1. The fan opens right of a left foot, within the range.
    const fan: Polygon.IPoint[] = Region.reachable("left", 0.1, 0.6);
    assert.ok(fan.every(
        (p: Polygon.IPoint): boolean =>
          p.y <= -0.05 + PhysicalTolerance.ROUNDING &&
          Math.hypot(p.x, p.y) <=
            Math.hypot(0.6, 0.05) + PhysicalTolerance.ROUNDING,
      ), "fan side and range");

    // 2. Inside the foot: the fan.
    assert.deepEqual(region({ x: 0.02, y: 0.01 }, 0.4), fan, "inside");

    // 3. No time left: the capture point is on the region, the foot is not.
    const now: Polygon.IPoint[] = region({ x: 0, y: -0.15 }, 0);
    assert.ok(on(now, { x: 0, y: -0.15 }), "capture on region");
    assert.ok(!on(now, { x: 0, y: 0 }), "foot off region");

    // 4. The predictions within reach are on the region: from below the foot
    // the capture point sees its back edge's two corners.
    const capture: Polygon.IPoint = { x: 0.05, y: -0.12 };
    const later: Polygon.IPoint[] = region(capture, 0.2);
    const growth: number = Math.exp(omega * 0.2);
    const predictions: Polygon.IPoint[] = [
      { x: -0.1, y: -0.05 },
      { x: 0.1, y: -0.05 },
    ]
      .map(
        (cop: Polygon.IPoint): Polygon.IPoint => ({
          x: cop.x + (capture.x - cop.x) * growth,
          y: cop.y + (capture.y - cop.y) * growth,
        }),
      )
      .filter(
        (p: Polygon.IPoint): boolean =>
          p.y < -0.05 && Math.hypot(p.x, p.y) < 0.59,
      );
    assert.equal(predictions.length, 2, "predictions in reach");
    assert.ok(predictions.every((p: Polygon.IPoint): boolean => on(later, p)), "predictions on region");

    // 5. Out of reach: empty.
    const far: Polygon.IPoint[] = region({ x: 0, y: -0.5 }, 0.5);
    assert.deepEqual(far, [], "empty");
    assert.equal(Polygon.area(far), 0, "area");
  });
});
