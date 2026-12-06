import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { apexQuadrupedPoleSwing } from "./apexQuadrupedPoleSwing";
import type { IQuadrupedPoleSwingBar } from "./IQuadrupedPoleSwingBar";
import type { IQuadrupedPoleSwingClearance } from "./IQuadrupedPoleSwingClearance";
import type { IQuadrupedPoleSwingCrossing } from "./IQuadrupedPoleSwingCrossing";
import type { IQuadrupedPoleSwingProbe } from "./IQuadrupedPoleSwingProbe";

/** A pole 0.5 m up along world Z through x = offset, reached at 0.1 m. */
function pole(offset: number): IQuadrupedPoleSwingClearance {
  return {
    reach: 0.1,
    reachSquared: 0.01,
    across: (at: IAutoMovieVector3): IQuadrupedPoleSwingCrossing => ({ distance: Math.abs(at.x - offset), height: 0.5 }),
  };
}

function probe(rise: number): IQuadrupedPoleSwingProbe {
  return { share: 0.5, weight: 0.5, along: 0.5, rise, time: 1 };
}

/** An upright 0.2 m bar standing on the ground at the origin. */
const BAR: IQuadrupedPoleSwingBar = { ground: { x: 0, y: 0, z: 0 }, axis: { x: 0, y: 0.2, z: 0 } };

describe("apexQuadrupedPoleSwing", (): void => {
  test("needs no apex when no pole is crossed", (): void => {
    assert.equal(apexQuadrupedPoleSwing([], [probe(1)], (): IQuadrupedPoleSwingBar => BAR), 0);
    assert.equal(apexQuadrupedPoleSwing([pole(0.1)], [probe(1)], (): IQuadrupedPoleSwingBar => BAR), 0);
  });

  test("lifts the bar's lowest point over the pole's top divided by the knot's rise", (): void => {
    // The pole's top at 0.5 + 0.1 above the bar's foot, at rise one half.
    const apex: number = apexQuadrupedPoleSwing([pole(0)], [probe(0.5)], (): IQuadrupedPoleSwingBar => BAR);
    assert.ok(Math.abs(apex - 1.2) < 1e-12, String(apex));
  });

  test("takes the round reach off the axis at a side distance", (): void => {
    // At 0.06 m aside the round reach's height is sqrt(0.01 - 0.0036) = 0.08.
    const apex: number = apexQuadrupedPoleSwing([pole(0.06)], [probe(1)], (): IQuadrupedPoleSwingBar => BAR);
    assert.ok(Math.abs(apex - 0.58) < 1e-12, String(apex));
  });

  test("is set by the knot with the least rise", (): void => {
    const apex: number = apexQuadrupedPoleSwing([pole(0)], [probe(1), probe(0.25)], (): IQuadrupedPoleSwingBar => BAR);
    assert.ok(Math.abs(apex - 2.4) < 1e-12, String(apex));
  });
});
