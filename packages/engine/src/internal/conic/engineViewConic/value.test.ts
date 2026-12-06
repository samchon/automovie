import type { IAutoMovieViewConic } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { value } from "./value";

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

test("reads the ellipse radius and the guide extent", (): void => {
  for (const phi of [0.2, 1, 2.5, 3.9, 6]) assert.ok(Math.abs(value(ellipseCurve(), phi) - ellipse(phi)[0]) < 1e-14);
  assert.equal(value(asymmetricCurve(), Math.PI), 4);
});

test("reads every piece of an asymmetric curve continuously", (): void => {
  const curve = asymmetricCurve();
  let previous: number = value(curve, 0);
  for (let phi: number = 1e-3; phi < 2 * Math.PI; phi += 1e-3) {
    const next: number = value(curve, phi);
    assert.ok(Math.abs(next - previous) < 0.02, `${phi}`);
    previous = next;
  }
});

test("throws on a failed curve", (): void => {
  assert.throws((): unknown => value({ quarters: [], failure: "refused" }, 0.3), /failed \(refused\)/);
});
