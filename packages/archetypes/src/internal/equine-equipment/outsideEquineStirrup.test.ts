import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedBarrelSection } from "../quadruped-anatomy/IQuadrupedBarrelSection";
import type { IEquineStirrupSection } from "./IEquineStirrupSection";
import { outsideEquineStirrup } from "./outsideEquineStirrup";

import { EQUINE_STIRRUP_LEATHER_RADIUS } from "./EQUINE_STIRRUP_LEATHER_RADIUS";

// A round barrel, whose parallel curve one leather radius out is the circle of
// radius 0.3 + 0.008.
const ROUND: IQuadrupedBarrelSection = { halfWidth: 0.3, halfDepth: 0.3 };
const OUT: number = ROUND.halfWidth + EQUINE_STIRRUP_LEATHER_RADIUS;

describe("outsideEquineStirrup", (): void => {
  test("runs straight when the line between the ends clears the barrel", (): void => {
    const start: IEquineStirrupSection = { x: 0.35, y: 0.2 };
    const end: IEquineStirrupSection = { x: 0.35, y: -0.6 };
    assert.deepEqual(outsideEquineStirrup({ start, end, section: ROUND }), [
      start,
      end,
    ]);
  });

  test("wraps the flank outside the barrel when the straight line would cut it", (): void => {
    const start: IEquineStirrupSection = { x: 0.2, y: 0.4 };
    const end: IEquineStirrupSection = { x: 0.2, y: -0.5 };
    const route: readonly IEquineStirrupSection[] = outsideEquineStirrup({
      start,
      end,
      section: ROUND,
    });
    // The tangent points lie at 0.296 and −0.229 rad, 0.525 rad apart; each
    // corner run turns at most 2·acos(0.308 / 0.316) = 0.451 rad, so two
    // corners sit between the two tangent points.
    assert.equal(route.length, 6);
    assert.deepEqual(route[0], start);
    assert.deepEqual(route.at(-1), end);
    for (const point of route.slice(1, -1)) {
      const distance: number = Math.hypot(point.x, point.y);
      assert.ok(distance >= OUT - 1e-9, `inside the parallel curve by ${OUT - distance}`);
      assert.ok(distance <= OUT + EQUINE_STIRRUP_LEATHER_RADIUS + 1e-9);
    }
    for (let index: number = 1; index < route.length; ++index) {
      const a: IEquineStirrupSection | undefined = route[index - 1];
      const b: IEquineStirrupSection | undefined = route[index];
      if (a === undefined || b === undefined) return assert.fail("gap");
      // The run's nearest point to the axis stays on or outside the curve.
      const dx: number = b.x - a.x;
      const dy: number = b.y - a.y;
      const share: number = Math.max(
        0,
        Math.min(1, -(a.x * dx + a.y * dy) / (dx * dx + dy * dy)),
      );
      const nearest: number = Math.hypot(a.x + share * dx, a.y + share * dy);
      assert.ok(nearest >= OUT - 1e-9, `run ${index} cuts in by ${OUT - nearest}`);
    }
  });
});
