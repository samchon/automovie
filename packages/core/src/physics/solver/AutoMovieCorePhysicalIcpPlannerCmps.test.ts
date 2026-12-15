import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieCorePhysicalIcpPlanner,
  AutoMovieCorePhysicalIcpPlannerCmps,
} from "../../index";
import { PhysicalTolerance } from "../../internal/test/engine/PhysicalTolerance";

describe("AutoMovieCorePhysicalIcpPlannerCmps", (): void => {
  /**
   * The 201903 reference pivots land where IHMC's calculator puts them
   * (`ReferenceCentroidalMomentumPivotLocationsCalculator` l.546-797), with the
   * planner's parameters: Atlas's offsets and bounds, the code's 1/3 step share
   * and 1 cm safe distance.
   *
   * Feet are 22 x 10 cm rectangles centred on their soles, facing world +x; a
   * sole's left is world -z. The left support sole is at the origin and the right
   * foot steps to world (0.3, 0.2), 0.3 m ahead and 0.2 m right.
   *
   * 1. The left foot's entry pivot: no forward offset (1/3 of the zero step to its
   *    own origin, within [0, 0.03]) and the -0.005 inside offset negated for the
   *    left side, 5 mm outward: world (0, -0.005).
   * 2. Its exit pivot: 1/3 of the 0.3 m step clamped to 0.08 forward, and 0.025
   *    inward, toward the right: world (0.08, 0.025).
   * 3. The right foot mirrors the inside offsets: entry world (0, 0.205) on a right
   *    sole at (0, 0.2), 5 mm further right.
   * 4. An offset outside the foot shrunk by 1 cm is projected onto it.
   * 5. The final pivot between the feet, chicken 0.5, is the joint hull's centroid,
   *    by symmetry their midpoint (0.15, 0.1); chicken 0 and 1 are the feet's
   *    centroids and 0.25 halfway to the middle.
   * 6. A foot of one point puts the exit pivot on it.
   */
  test("the 201903 reference pivots land where IHMC's calculator puts them (`ReferenceCentroidalMomentumPivotLocationsCalculator` l.546-797), with the planner's parameters", (): void => {
    const cmps = AutoMovieCorePhysicalIcpPlannerCmps;
    const p: AutoMovieCorePhysicalIcpPlannerCmps.IParameters =
      AutoMovieCorePhysicalIcpPlanner.defaults();
    const rectangle = [
      { x: -0.11, y: -0.05 },
      { x: 0.11, y: -0.05 },
      { x: 0.11, y: 0.05 },
      { x: -0.11, y: 0.05 },
    ];
    function foot(
      side: "left" | "right",
      x: number,
      z: number,
      polygon = rectangle,
    ): AutoMovieCorePhysicalIcpPlannerCmps.IFoot {
      return {
        side,
        frame: { origin: { x, z }, forward: { x: 1, z: 0 } },
        polygon,
      };
    }
    function near(
      title: string,
      a: { x: number; z: number },
      b: { x: number; z: number },
    ): void {
      return assert.ok(Math.abs(a.x - b.x) <= PhysicalTolerance.ROUNDING &&
          Math.abs(a.z - b.z) <= PhysicalTolerance.ROUNDING, `${title}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
    }
    const left = foot("left", 0, 0);
    const right = foot("right", 0.3, 0.2);

    const upcoming = cmps.centroid(right);
    // 1-2. The left support's pivots.
    near("left entry", cmps.entry(left, p), { x: 0, z: -0.005 });
    near("left exit", cmps.prepareExit(left, p)(upcoming), {
      x: 0.08,
      z: 0.025,
    });

    // 3. The right foot mirrors the inside offsets.
    near("right entry", cmps.entry(foot("right", 0, 0.2), p), { x: 0, z: 0.205 });

    // 4. An offset past the shrunk foot is projected onto it.
    near(
      "projected",
      cmps.entry(left, { ...p, entryOffset: { x: 0, y: -0.2 } }),
      { x: 0, z: -0.04 },
    );

    // 5. The final pivot.
    near("between", cmps.prepareBetween(left, p)(right), { x: 0.15, z: 0.1 });
    near("chicken 0", cmps.prepareBetween(left, { ...p, chicken: 0 })(right), {
      x: 0,
      z: 0,
    });
    near("chicken 1", cmps.prepareBetween(left, { ...p, chicken: 1 })(right), {
      x: 0.3,
      z: 0.2,
    });
    near(
      "chicken 0.25",
      cmps.prepareBetween(left, { ...p, chicken: 0.25 })(right),
      {
        x: 0.075,
        z: 0.05,
      },
    );

    // 6. A point foot.
    near(
      "point foot",
      cmps.prepareExit(
        foot("left", 0, 0, [{ x: 0.02, y: 0.01 }]),
        p,
      )(upcoming),
      { x: 0.02, z: -0.01 },
    );
  });

  /** A caller's edit to one parameter record never reaches the next. */
  test("the planner's defaults are a new record, nested offsets and bounds included, on each call", (): void => {
    const edited: AutoMovieCorePhysicalIcpPlanner.IParameters =
      AutoMovieCorePhysicalIcpPlanner.defaults();
    edited.swing = 9;
    edited.entryOffset.y = 9;
    edited.exitBounds.max = 9;
    const fresh: AutoMovieCorePhysicalIcpPlanner.IParameters =
      AutoMovieCorePhysicalIcpPlanner.defaults();
    assert.equal(fresh.swing, 0.6);
    assert.equal(fresh.entryOffset.y, -0.005);
    assert.equal(fresh.exitBounds.max, 0.08);
  });
});
