import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSkinFixedEdge } from "./prepareSkinFixedEdge";

test("projects one free column onto the exact section of the stretch ball", (): void => {
  const residual: Float64Array = new Float64Array(3);
  const root: number = Math.sqrt(3);
  for (const [edge, point, expected] of [
    [0, [3, 4, 0], [1.2, 1.6, 0]],
    [1, [3 * root, 6.4, 0], [0.6 * root, 1.6, 0]],
    [2, [1, 3, 4], [0, 1.2, 1.6]],
    [3, [1, 3, 4], [0, 1.2, 1.6]],
  ] as const) {
    const project: ReturnType<typeof prepareSkinFixedEdge> =
      prepareSkinFixedEdge(2, edge, 0, 0);
    const squared: number = project(residual, point[0], point[1], point[2]);
    let distance: number = 0;
    for (let i: number = 0; i < 3; ++i) {
      const error: number = point[i]! - expected[i]!;
      distance += error * error;
      assert.ok(Math.abs(residual[i]! - error) < 1e-12);
    }
    assert.ok(Math.abs(squared - distance) < 1e-12);
    assert.equal(project(residual, 0, 1, 0), 0);
  }
});

test("satisfies KKT ellipsoid optimality across axial, radial, isotropic, skewed and small-scale inputs without quartic underflow", (): void => {
  const residual: Float64Array = new Float64Array(3);
  // Axial (perpendicular = 0), radial (parallel = 0), isotropic (edge = 0), skewed aspect ratio.
  const cases: readonly (readonly [number, number, readonly [number, number, number]])[] = [
    [2, 1.5, [5, 0, 0]],
    [2, 1.5, [0, 5, 0]],
    [2, 0, [3, 4, 5]],
    [1, 0.9999, [10, 10, 0]],
    [1, 0.9999, [0.02, 1.0001, 0]],
    [2, 1.2, [0.001, 2.5, 3.1]],
    [2, 1.999, [2.1, 2.2, 2.3]],
  ];
  for (const [maximum, edge, [u, v, w]] of cases) {
    const project = prepareSkinFixedEdge(maximum, edge, 0, 0);
    const squared: number = project(residual, u, v, w);
    const px: number = u - residual[0]!;
    const py: number = v - residual[1]!;
    const pz: number = w - residual[2]!;
    const a: number = maximum * maximum - edge * edge;
    const b: number = maximum * maximum;
    // Projected point must lie on the ellipsoid boundary: px^2 / a + (py^2 + pz^2) / b = 1.
    const onSurface: number = (px * px) / a + (py * py + pz * pz) / b;
    assert.ok(
      Math.abs(onSurface - 1) < 1e-12,
      `expected boundary value 1, got ${onSurface} for max=${maximum}, edge=${edge}`,
    );
    // Residual must be parallel to the outward normal (px / a, py / b, pz / b).
    const nx: number = px / a;
    const ny: number = py / b;
    const nz: number = pz / b;
    const crossX: number = residual[1]! * nz - residual[2]! * ny;
    const crossY: number = residual[2]! * nx - residual[0]! * nz;
    const crossZ: number = residual[0]! * ny - residual[1]! * nx;
    const normalLen: number = Math.hypot(nx, ny, nz);
    const resLen: number = Math.sqrt(squared);
    assert.ok(
      Math.hypot(crossX, crossY, crossZ) <= 1e-11 * normalLen * resLen,
      `residual not normal to ellipsoid for max=${maximum}, edge=${edge}`,
    );
  }
  // Small-scale invariance: normalizing by b = maximum^2 avoids a*parallel = O(maximum^4) underflow.
  // Old code computed ap = a * parallel which underflowed to 0 at maximum = 1e-100 and returned 0.
  const scale: number = 1e-100;
  const projectUnit = prepareSkinFixedEdge(2, 1, 0, 0);
  const projectSmall = prepareSkinFixedEdge(2 * scale, 1 * scale, 0, 0);
  const unitRes: Float64Array = new Float64Array(3);
  const smallRes: Float64Array = new Float64Array(3);
  projectUnit(unitRes, 3, 4, 0);
  const smallSq: number = projectSmall(smallRes, 3 * scale, 4 * scale, 0);
  assert.ok(smallSq > 0, `expected positive projection at scale ${scale}, got ${smallSq}`);
  for (let i: number = 0; i < 3; ++i) {
    assert.ok(
      Math.abs(smallRes[i]! / scale - unitRes[i]!) < 1e-12,
      `component ${i}: ${smallRes[i]! / scale} vs ${unitRes[i]!}`,
    );
  }
});
