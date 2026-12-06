import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbFrame, IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameControls } from "./humanLimbFrameControls";

const TOLERANCE: number = 1e-12;
// u = x, v = z, so the normal v x u is +y.
const FRAME: IAutoMovieLoftSectionFrame = { origin: [4, -2, 7], u: [1, 0, 0], v: [0, 0, 1] };

describe("humanLimbFrameControls", () => {
  test("charts the ring in the section's (u, v) so the periodic spline passes through every point", () => {
    const count: number = 12;
    const sample: IAutoMovieHumanLimbFrame.ISample = ellipse(count, 30, 20, 0);
    const { coefficients } = humanLimbFrameControls(sample, count);
    assert.equal(coefficients.length, 2 * count);
    for (let m: number = 0; m < count; m++) {
      const phase: number = (2 * Math.PI * m) / count;
      const [u, v] = AutoMovieEngineSplineCurve.evaluate(coefficients, count, phase);
      assert.ok(Math.abs(u - 30 * Math.cos(phase)) <= TOLERANCE, `u at ${m}`);
      assert.ok(Math.abs(v - 20 * Math.sin(phase)) <= TOLERANCE, `v at ${m}`);
    }
  });

  test("reads a constant offset along the normal as a constant lift, one coefficient per ring point", () => {
    const { lift } = humanLimbFrameControls(ellipse(16, 10, 10, 2.5), 16);
    assert.equal(lift.length, 16);
    for (const value of lift) assert.ok(Math.abs(value - 2.5) <= TOLERANCE);
  });

  test("gives a flat ring zero lift", () => {
    const { lift } = humanLimbFrameControls(ellipse(8, 10, 5, 0), 8);
    for (const value of lift) assert.ok(Math.abs(value) <= TOLERANCE);
  });
});

function ellipse(count: number, a: number, b: number, lift: number): IAutoMovieHumanLimbFrame.ISample {
  const ring: AutoMovieVector3Tuple[] = Array.from({ length: count }, (_: unknown, m: number): AutoMovieVector3Tuple => {
    const phase: number = (2 * Math.PI * m) / count;
    return [
      FRAME.origin[0] + a * Math.cos(phase),
      FRAME.origin[1] + lift,
      FRAME.origin[2] + b * Math.sin(phase),
    ];
  });
  return { station: 0, frame: FRAME, ring };
}
