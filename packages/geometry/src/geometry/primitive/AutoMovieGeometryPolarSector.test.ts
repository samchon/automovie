import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMoviePolarSector } from "../curve/IAutoMoviePolarSector";
import { AutoMovieGeometryPolarSector } from "./AutoMovieGeometryPolarSector";

describe("AutoMovieGeometryPolarSector", (): void => {
  test("evaluates C2 polar sectors, fullness inversion and section points across scales and turns", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const guides: readonly IAutoMoviePolarSector.IGuide[] = [
        { angle: 0, value: 2 * scale, slope: 0, curvature: 0 },
        { angle: Math.PI / 2, value: 3 * scale, slope: 0, curvature: 0 },
        { angle: Math.PI, value: 2 * scale, slope: 0, curvature: 0 },
        { angle: (3 * Math.PI) / 2, value: 1.5 * scale, slope: 0, curvature: 0 },
      ];
      const targetMid: number = 3.25 * scale;
      const f0: number = AutoMovieGeometryPolarSector.fullnessAt(
        guides[0]!,
        guides[1]!,
        Math.PI / 2,
        targetMid,
      );
      const fullness: readonly number[] = [f0, 0, 0, 0];

      // Fullness places sector 0's midpoint exactly at targetMid.
      const midJet = AutoMovieGeometryPolarSector.radius(
        guides,
        fullness,
        Math.PI / 4,
      );
      assert.ok(Math.abs(midJet[0] - targetMid) <= 1e-11 * scale);

      // Periodicity modulo 2*pi matches at negative and wrapped angles.
      const atGuide = AutoMovieGeometryPolarSector.radius(guides, fullness, Math.PI / 2);
      const wrapped = AutoMovieGeometryPolarSector.radius(
        guides,
        fullness,
        Math.PI / 2 - 2 * Math.PI,
      );
      assert.ok(Math.abs(atGuide[0] - 3 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(wrapped[0] - atGuide[0]) <= 1e-11 * scale);
      assert.ok(Math.abs(atGuide[1]) <= 1e-11 * scale);

      // Point and derivatives on constant circle jet [r, 0, 0] at phi = 0:
      // p = (r, 0), p' = (0, r), p'' = (-r, 0).
      const [p, p1, p2] = AutoMovieGeometryPolarSector.point([2 * scale, 0, 0], 0);
      assert.ok(Math.abs(p[0]! - 2 * scale) <= 1e-12 * scale && Math.abs(p[1]!) <= 1e-12 * scale);
      assert.ok(Math.abs(p1[0]!) <= 1e-12 * scale && Math.abs(p1[1]! - 2 * scale) <= 1e-12 * scale);
      assert.ok(Math.abs(p2[0]! + 2 * scale) <= 1e-12 * scale && Math.abs(p2[1]!) <= 1e-12 * scale);
    }

    // Refusals for invalid guide counts, fullness mismatch and non-increasing angles
    const g: IAutoMoviePolarSector.IGuide = { angle: 0, value: 1, slope: 0, curvature: 0 };
    assert.throws(() => AutoMovieGeometryPolarSector.radius([g], [0], 0));
    assert.throws(() =>
      AutoMovieGeometryPolarSector.radius([g, { ...g, angle: 1 }], [0], 0),
    );
    assert.throws(() =>
      AutoMovieGeometryPolarSector.radius([g, { ...g, angle: 0 }], [0, 0], 0),
    );
  });
});
