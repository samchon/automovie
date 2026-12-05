import type { IAutoMovieArcLengthJet } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanGuidePublish } from "./humanGuidePublish";

describe("humanGuidePublish", () => {
  test("publishes a circle's point, unit tangent and inward curvature 1 / r", () => {
    const angle: number = 0.7;
    const jet: IAutoMovieArcLengthJet = humanGuidePublish({ angle, value: 4, slope: 0, curvature: 0 });
    const e: number[] = [Math.cos(angle), Math.sin(angle)];
    assert.ok(Math.abs(jet.point[0]! - 4 * e[0]!) < 1e-15 && Math.abs(jet.point[1]! - 4 * e[1]!) < 1e-15);
    assert.ok(Math.abs(jet.tangent[0]! + e[1]!) < 1e-15 && Math.abs(jet.tangent[1]! - e[0]!) < 1e-15);
    assert.ok(Math.abs(jet.curvature[0]! + e[0]! / 4) < 1e-15 && Math.abs(jet.curvature[1]! + e[1]! / 4) < 1e-15);
  });

  test("scales the whole radius jet, so a doubled circle has half the curvature", () => {
    const jet: IAutoMovieArcLengthJet = humanGuidePublish({ angle: 0, value: 4, slope: 0, curvature: 0 }, 2);
    assert.deepEqual(jet.point, [8, 0]);
    assert.ok(Math.abs(jet.curvature[0]! + 1 / 8) < 1e-15);
  });

  test("tilts the tangent by the radius slope", () => {
    // r(phi) = r0 + k phi at phi = 0: p' = (k, r0), so the tangent leans by atan(k / r0) off the circle's.
    const jet: IAutoMovieArcLengthJet = humanGuidePublish({ angle: 0, value: 3, slope: 4, curvature: 0 });
    assert.ok(Math.abs(jet.tangent[0]! - 0.8) < 1e-15 && Math.abs(jet.tangent[1]! - 0.6) < 1e-15);
  });
});
