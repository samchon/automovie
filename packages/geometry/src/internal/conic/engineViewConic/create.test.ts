import assert from "node:assert/strict";
import { test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { turned } from "./turned";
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
    for (let i: number = 1; i < 16; ++i)
      assert.equal(cuts[q]![i], turned(extents[q]!, extents[(q + 1) % 4]!, shoulders[q]!, i / 16));
});

test("reports a refused preparation without quarters", (): void => {
  const curve = create([3, 2, 3], [E, E, E], [1, 1, 1]);
  assert.notEqual(curve.failure, null);
  assert.deepEqual(curve.quarters, []);
});
