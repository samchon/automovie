import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { ConstructionConicFieldOracle } from "../../test/engine/construction/ConstructionConicFieldOracle";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { read } from "./read";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

const E: number = Math.SQRT2 - 1;
// The ellipse x^2/9 + y^2/4 = 1 in all four quarters: every guide keeps its own curvature, so no end patch.
function ellipseCurve(): IAutoMovieViewConic.ICurve {
  return create([3, 2, 3, 2], [E, E, E, E], curvatures(NUMBER, [3, 2, 3, 2], [E, E, E, E]));
}
// Unequal neighbours: each guide shares the smaller curvature, so the other side needs a G2 end.
function asymmetricCurve(): IAutoMovieViewConic.ICurve {
  const extents: number[] = [3, 2, 4, 1];
  const shoulders: number[] = [0.2, 0.4, 0.6, 0.3];
  return create(extents, shoulders, curvatures(NUMBER, extents, shoulders));
}

// The ellipse polar jet [r, dr/dphi, d2r/dphi2].
function ellipse(phi: number): [number, number, number] {
  const jet = ConstructionConicFieldOracle.ellipse([3, 0, 0], [2, 0, 0], phi);
  return [jet[0], jet[2], jet[5]];
}

test("reads the ellipse polar jet", (): void => {
  for (const phi of [0.2, 1, 2.5, 3.9, 6]) {
    const ray = read(ellipseCurve(), phi)!;
    const [r, r1, r2] = ellipse(phi);
    assert.ok(Math.abs(ray.radial[0] - r) < 1e-14, `r ${phi}`);
    assert.ok(Math.abs(ray.radial[1] - r1) < 1e-12, `r' ${phi}`);
    assert.ok(Math.abs(ray.radial[2] - r2) < 1e-11, `r'' ${phi}`);
    assert.equal(ray.kind, "conic");
  }
});

test("reads a guide phase from its prepared guide", (): void => {
  const curve = asymmetricCurve();
  for (let q: number = 0; q < 4; q++) {
    const arc = curve.quarters[q]!;
    const ray = read(curve, (q * Math.PI) / 2)!;
    assert.deepEqual(ray.radial, [arc.extents[0], 0, arc.guides[0]]);
    assert.equal(ray.logCurvature, AutoMovieGeometryMath.log(arc.curvatures[0]));
    assert.equal(ray.distance, 0);
  }
});

test("joins the G2 ends to the conic continuously and reverses final ends", (): void => {
  const curve = asymmetricCurve();
  // A G2 end ramps its curvature over about 1e-4 rad, so its phase derivative is large: step well inside it.
  const step: number = 1e-12;
  for (let q: number = 0; q < 4; q++) {
    const arc = curve.quarters[q]!;
    const base: number = (q * Math.PI) / 2;
    const joints: number[] = [
      ...(arc.start === null ? [] : [base + arc.start.angle]),
      ...(arc.end === null ? [] : [base + Math.PI / 2 - arc.end.angle]),
    ];
    for (const joint of joints) {
      const before = read(curve, joint - step)!;
      const after = read(curve, joint + step)!;
      assert.notEqual(before.kind, after.kind);
      for (let i: number = 0; i < 3; i++)
        assert.ok(Math.abs(before.radial[i]! - after.radial[i]!) < 1e-6 * (1 + Math.abs(after.radial[i]!)), `q${q} [${i}] ${before.kind} ${before.radial} k ${Math.exp(before.logCurvature)} vs ${after.kind} ${after.radial} k ${Math.exp(after.logCurvature)}`);
    }
    if (arc.end !== null) {
      const ray = read(curve, base + Math.PI / 2 - arc.end.angle / 2)!;
      assert.equal(ray.kind, "end", `q${q} kind`);
      assert.equal(ray.reverse, true, `q${q} reverse`);
      // The distance to the quarter end is a rounded phase difference.
      assert.ok(Math.abs(ray.distance - arc.end.angle / 2) < 1e-15, `q${q} distance ${ray.distance}`);
    }
  }
});

test("reads nothing on a failed curve", (): void => {
  assert.equal(read({ quarters: [], failure: "refused" }, 0.3), null);
});
