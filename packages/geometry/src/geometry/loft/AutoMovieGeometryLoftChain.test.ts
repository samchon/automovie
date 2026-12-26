import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryLoftChain } from "./AutoMovieGeometryLoftChain";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";

describe("AutoMovieGeometryLoftChain", (): void => {
  test("verifies closed, station, coefficients, derivative, bracket, lift, frame, placement, axis, section, center, local and ring across scales and refusals", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const r: number = 10 * scale;
      const h: number = 20 * scale;
      const circleCoeffs = (radius: number): number[] => [
        radius, 0, -radius, 0,
        0, radius, 0, -radius,
      ];
      const zeros8: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
      const chain: IAutoMovieLoftChain = {
        name: `cyl_${scale}`,
        basis: "spline",
        order: 4,
        rule: "polar",
        samples: 8,
        layers: [
          {
            y: 0,
            coefficients: circleCoeffs(r),
            slopes: zeros8,
            lift: [0, 0, 0, 0],
            liftSlopes: [0, 0, 0, 0],
            frame: { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] },
          },
          {
            y: h,
            coefficients: circleCoeffs(2 * r),
            slopes: zeros8,
            lift: [scale, scale, scale, scale],
            liftSlopes: [0, 0, 0, 0],
            frame: { origin: [0, h, 0], u: [1, 0, 0], v: [0, 0, 1] },
          },
        ],
      };

      assert.equal(AutoMovieGeometryLoftChain.closed(chain, "bottom"), false);
      assert.equal(AutoMovieGeometryLoftChain.closed(chain, "top"), false);
      assert.equal(AutoMovieGeometryLoftChain.station(chain, "bottom"), 0);
      assert.equal(AutoMovieGeometryLoftChain.station(chain, "top"), h);
      assert.deepEqual(AutoMovieGeometryLoftChain.bracket(chain, 0.5 * h), [0, 1]);

      const midCoeffs = AutoMovieGeometryLoftChain.coefficients(chain, 0.5 * h);
      assert.equal(midCoeffs.length, 8);
      assert.ok(Math.abs(midCoeffs[0]! - 1.5 * r) <= 1e-9 * scale);

      const midDeriv = AutoMovieGeometryLoftChain.derivative(chain, 0.5 * h);
      assert.equal(midDeriv.length, 8);
      assert.ok(midDeriv[0]! > 0);

      const midLift = AutoMovieGeometryLoftChain.lift(chain, 0.5 * h);
      assert.ok(midLift !== null && Math.abs(midLift[0]! - 0.5 * scale) <= 1e-9 * scale);

      const midFrame = AutoMovieGeometryLoftChain.frame(chain, 0.5 * h);
      assert.ok(Math.abs(midFrame.origin[1] - 0.5 * h) <= 1e-9 * scale);

      const placed = AutoMovieGeometryLoftChain.placement(chain, 0.5 * h);
      assert.equal(placed.success, true);
      if (placed.success)
        assert.ok(Math.abs(placed.value.axis[1] - (0.5 * h + 0.5 * scale)) <= 1e-9 * scale);

      const axisPt = AutoMovieGeometryLoftChain.axis(chain, 0.5 * h);
      assert.ok(Math.abs(axisPt[1] - (0.5 * h + 0.5 * scale)) <= 1e-9 * scale);

      const ctr = AutoMovieGeometryLoftChain.center(chain, midCoeffs);
      assert.ok(Math.abs(ctr[0]) <= 1e-11 * scale && Math.abs(ctr[1]) <= 1e-11 * scale);

      const secPt = AutoMovieGeometryLoftChain.section(chain, midCoeffs, 0);
      assert.ok(secPt[0] > 0 && Math.abs(secPt[1]) <= 1e-9 * scale);

      const locals = AutoMovieGeometryLoftChain.local(chain, 0.5 * h, [[3 * scale, 0.5 * h, 4 * scale]]);
      assert.ok(Math.abs(locals[0]![0] - 3 * scale) <= 1e-9 * scale);
      assert.ok(Math.abs(locals[0]![1] - 4 * scale) <= 1e-9 * scale);

      const ringRes = AutoMovieGeometryLoftChain.ring(chain, 0.5 * h, [0, Math.PI / 2, Math.PI]);
      assert.equal(ringRes.success, true);
      if (ringRes.success) assert.equal(ringRes.value.length, 3);
    }

    // Refusals outside principal station domain
    const unitChain: IAutoMovieLoftChain = {
      name: "unit",
      basis: "spline",
      order: 4,
      rule: "polar",
      samples: 4,
      layers: [
        { y: 0, coefficients: [1, 0, 0, 1, -1, 0, 0, -1], slopes: [0, 0, 0, 0, 0, 0, 0, 0] },
        { y: 10, coefficients: [1, 0, 0, 1, -1, 0, 0, -1], slopes: [0, 0, 0, 0, 0, 0, 0, 0] },
      ],
    };
    assert.equal(AutoMovieGeometryLoftChain.lift(unitChain, 5), null);
    assert.throws(() => AutoMovieGeometryLoftChain.bracket(unitChain, -5));
    assert.throws(() => AutoMovieGeometryLoftChain.coefficients(unitChain, 20));
    assert.throws(() => AutoMovieGeometryLoftChain.axis(unitChain, 20));
    assert.equal(AutoMovieGeometryLoftChain.placement(unitChain, 20).success, false);
    assert.equal(AutoMovieGeometryLoftChain.ring(unitChain, 20, [0]).success, false);
  });
});
