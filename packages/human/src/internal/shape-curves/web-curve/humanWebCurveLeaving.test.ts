import type { AutoMovieVector3Tuple, IAutoMovieArcLengthJet } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { HUMAN_WEB_CURVE_H } from "./HUMAN_WEB_CURVE_H";
import { humanWebCurveLeaving } from "./humanWebCurveLeaving";

describe("humanWebCurveLeaving", () => {
  // A parabola through the ring point with first derivative (1, 0, 0) and second (0, 2a, 0), where the
  // one-sided three-point rule is exact.
  const a: number = 0.3;
  const curve = (s: number): AutoMovieVector3Tuple => [2 + s, 1 + a * s * s, -4];
  const near = (p: readonly number[], q: readonly number[]): boolean =>
    p.every((x: number, k: number): boolean => Math.abs(x - q[k]!) < 1e-9);

  test("publishes a child's curve entering the ring from samples a step apart inward", () => {
    const jet: IAutoMovieArcLengthJet = humanWebCurveLeaving(curve(0), curve(HUMAN_WEB_CURVE_H), curve(2 * HUMAN_WEB_CURVE_H), 1);
    assert.deepEqual(jet.point, [2, 1, -4]);
    assert.ok(near(jet.tangent, [1, 0, 0]));
    assert.ok(near(jet.curvature, [0, 2 * a, 0]));
  });

  test("publishes a parent's curve leaving the ring outward from samples a step apart behind it", () => {
    const jet: IAutoMovieArcLengthJet = humanWebCurveLeaving(curve(0), curve(-HUMAN_WEB_CURVE_H), curve(-2 * HUMAN_WEB_CURVE_H), -1);
    assert.ok(near(jet.tangent, [1, 0, 0]));
    assert.ok(near(jet.curvature, [0, 2 * a, 0]));
  });
});
