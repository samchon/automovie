import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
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

// The angle of the ray and the turn of the tangent since phase zero, added, at parameter t of the
// rational quadratic (a, 0), (a, b), (0, b) with weights 1, w = r / (1 - r), 1.
function nativeTurn(a: number, b: number, r: number, t: number): number {
  const s: number = 1 - t;
  const w: number = r / (1 - r);
  const x: number = a * (s * s + 2 * w * s * t);
  const y: number = b * (2 * w * s * t + t * t);
  // The quotient rule leaves these over the square of the denominator.
  const dx: number = -2 * a * (w * t * t + s * t);
  const dy: number = 2 * b * (w * s * s + s * t);
  return AutoMovieGeometryMath.atan2(y, x) + AutoMovieGeometryMath.atan2(-dx, dy);
}

test("prepares 17 increasing native-turn parameters per quarter", (): void => {
  const curve = asymmetricCurve();
  assert.equal(curve.failure, null);
  assert.equal(curve.quarters.length, 4);
  for (const arc of curve.quarters) {
    assert.equal(arc.parameters.length, 17);
    assert.equal(arc.parameters[0], 0);
    assert.equal(arc.parameters[16], 1);
    for (let i: number = 1; i < 17; i++) assert.ok(arc.parameters[i]! > arc.parameters[i - 1]!);
  }
  // A circle's middle turn is its middle parameter.
  const circle = create([1, 1, 1, 1], [E, E, E, E], curvatures(NUMBER, [1, 1, 1, 1], [E, E, E, E]));
  assert.ok(Math.abs(circle.quarters[0]!.parameters[8]! - 0.5) < 1e-15);
});

test("keeps patches only where a guide shares a smaller curvature", (): void => {
  assert.ok(ellipseCurve().quarters.every((arc) => arc.start === null && arc.end === null));
  const curve = asymmetricCurve();
  assert.ok(curve.quarters.some((arc) => arc.start !== null || arc.end !== null));
});

test("equal quarter turns keep independent cuts and respect changed shoulders", (): void => {
  const extents: number[] = [3, 2, 3, 2];
  const shoulders: number[] = [0.3, 0.4, 0.3, 0.5];
  const curve = create(extents, shoulders, curvatures(NUMBER, extents, shoulders));
  assert.equal(curve.failure, null);
  const cuts = curve.quarters.map((arc) => arc.parameters);
  assert.equal(new Set(cuts).size, 4);
  assert.deepEqual(cuts[0], cuts[2]);
  assert.notDeepEqual(cuts[1], cuts[3]);
  for (let q: number = 0; q < 4; ++q)
    for (let i: number = 1; i < 16; ++i) {
      const turn: number = nativeTurn(extents[q]!, extents[(q + 1) % 4]!, shoulders[q]!, cuts[q]![i]!);
      assert.ok(Math.abs(turn - (i * Math.PI) / 16) < 1e-14, `${q} ${i}: ${turn}`);
    }
});

test("mirrors the turn of a quarter whose extents are exchanged", (): void => {
  const extents: number[] = [3, 2, 3, 2];
  const shoulders: number[] = [0.3, 0.3, 0.3, 0.3];
  const curve = create(extents, shoulders, curvatures(NUMBER, extents, shoulders));
  assert.equal(curve.failure, null);
  // Exchanged extents with a shoulder of their own are solved for themselves.
  const apart: number[] = [0.4, 0.3, 0.4, 0.4];
  const alone = create(extents, apart, curvatures(NUMBER, extents, apart));
  assert.equal(alone.failure, null);
  const [mirrored, solved] = [curve.quarters[1]!.parameters, alone.quarters[1]!.parameters];
  assert.notDeepEqual(mirrored, curve.quarters[0]!.parameters);
  for (let i: number = 0; i < 17; ++i)
    assert.ok(Math.abs(mirrored[i]! - solved[i]!) <= 1e-15, `${i}: ${mirrored[i]} vs ${solved[i]}`);
});

test("reports a refused preparation without quarters", (): void => {
  const curve = create([3, 2, 3], [E, E, E], [1, 1, 1]);
  assert.notEqual(curve.failure, null);
  assert.deepEqual(curve.quarters, []);
});
