import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { IAutoMovieConicFieldJet } from "../curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewChain } from "../loft/IAutoMovieViewChain";
import { AutoMovieGeometryViewChain } from "./AutoMovieGeometryViewChain";
import { AutoMovieGeometryViewSection } from "./AutoMovieGeometryViewSection";

describe("AutoMovieGeometryViewChain", (): void => {
  test("verifies of, primal, read, ringPoints, radius, jets and evaluate across scales and refusals", (): void => {
    const rho: number = AutoMovieGeometryViewSection.ELLIPSE;
    const cJet = (v: number, ds: number = 0): IAutoMovieConicFieldJet.IJet => [
      v,
      ds,
      0,
      0,
      0,
      0,
    ];

    for (const scale of [0.1, 1, 10]) {
      const a: number = 30 * scale;
      const b: number = 20 * scale;
      const fieldInput: IAutoMovieViewChain.IFieldInput = {
        points: [
          [cJet(a, 1), cJet(0)],
          [cJet(0), cJet(b, 0.5)],
          [cJet(-a, -1), cJet(0)],
          [cJet(0), cJet(-b, -0.5)],
        ],
        tangents: [
          [cJet(0), cJet(1)],
          [cJet(-1), cJet(0)],
          [cJet(0), cJet(-1)],
          [cJet(1), cJet(0)],
        ],
        shoulders: [cJet(rho), cJet(rho), cJet(rho), cJet(rho)],
      };

      const input: IAutoMovieViewChain.IInput = AutoMovieGeometryViewChain.primal(fieldInput);
      assert.deepEqual(input.points[0], [a, 0]);

      const sec = AutoMovieGeometryViewChain.of(input);
      assert.equal(sec.fault, null);
      assert.equal(sec.arcs.length, 4);

      const midPt = AutoMovieGeometryViewChain.evaluate(sec.arcs[0]!, 0.5);
      assert.ok(midPt[0] > 0 && midPt[1] > 0);

      const reader = AutoMovieGeometryViewChain.read(sec);
      const hit0 = reader(0);
      assert.ok(hit0 !== null && Math.abs(hit0.point[0] - a) <= 1e-9 * scale);

      const rad = AutoMovieGeometryViewChain.radius(sec);
      assert.ok(Math.abs(rad(0) - a) <= 1e-9 * scale);
      assert.ok(Math.abs(rad(Math.PI / 2) - b) <= 1e-9 * scale);

      const phases: number[] = [0, Math.PI / 2, Math.PI, 1.5 * Math.PI];
      const cosines: number[] = phases.map((p: number): number => AutoMovieGeometryMath.cos(p));
      const sines: number[] = phases.map((p: number): number => AutoMovieGeometryMath.sin(p));
      const outUV: Float64Array = new Float64Array(8);
      assert.equal(AutoMovieGeometryViewChain.ringPoints(sec, phases, cosines, sines, outUV), true);
      assert.ok(Math.abs(outUV[0]! - a) <= 1e-9 * scale);
      assert.ok(Math.abs(outUV[3]! - b) <= 1e-9 * scale);

      const jetRes = AutoMovieGeometryViewChain.jets(fieldInput);
      assert.equal(jetRes.success, true);
      if (jetRes.success) {
        const reading = jetRes.value(0);
        assert.ok(reading !== null && Math.abs(reading.radial[0] - a) <= 1e-9 * scale);
        assert.ok(Math.abs(reading.radial[1] - 1) <= 1e-9);
      }
    }

    // Refusals: NaN shoulder/point, non-finite phase in ringPoints, faulted radius throws
    const badSec = AutoMovieGeometryViewChain.of({
      points: [[10, 0], [0, 10], [-10, 0]],
      tangents: [[0, 1], [-1, 0], [0, -1]],
      shoulders: [Number.NaN, rho, rho],
    });
    assert.ok(badSec.fault !== null);
    assert.equal(AutoMovieGeometryViewChain.read(badSec)(0), null);
    assert.throws(() => AutoMovieGeometryViewChain.radius(badSec)(0));

    const validSec = AutoMovieGeometryViewChain.of({
      points: [[10, 0], [0, 10], [-10, 0], [0, -10]],
      tangents: [[0, 1], [-1, 0], [0, -1], [1, 0]],
      shoulders: [rho, rho, rho, rho],
    });
    assert.equal(
      AutoMovieGeometryViewChain.ringPoints(validSec, [Number.NaN], [1], [0], new Float64Array(2)),
      false,
    );
  });
});
