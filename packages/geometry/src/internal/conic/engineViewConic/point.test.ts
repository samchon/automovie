import assert from "node:assert/strict";
import { test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { point } from "./point";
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

test("reads quarter-local points on the phase ray", (): void => {
  for (const curve of [ellipseCurve(), asymmetricCurve()])
    for (let phi: number = 0.05; phi < 2 * Math.PI; phi += 0.17) {
      const at = point(curve, phi)!;
      const q: number = Math.floor(phi / (Math.PI / 2));
      assert.equal(at.quarter, q);
      assert.ok(Math.abs(Math.atan2(at.point[1], at.point[0]) - (phi - (q * Math.PI) / 2)) < 1e-12, `${phi}`);
    }
});

test("reads the ellipse", (): void => {
  for (const phi of [0.3, 1.9, 3.3, 5.5]) {
    const [x, y] = point(ellipseCurve(), phi)!.point;
    const q: number = Math.floor(phi / (Math.PI / 2));
    const [a, b] = q % 2 === 0 ? [3, 2] : [2, 3];
    assert.ok(Math.abs((x * x) / (a * a) + (y * y) / (b * b) - 1) < 1e-14, `${phi}`);
  }
});

test("reads nothing on a failed curve", (): void => {
  assert.equal(point({ quarters: [], failure: "refused" }, 0.3), null);
});
