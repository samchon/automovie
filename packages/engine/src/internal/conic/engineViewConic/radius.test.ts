import type { IAutoMovieViewConic } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { radius } from "./radius";

const E: number = Math.SQRT2 - 1;
// The ellipse x^2/9 + y^2/4 = 1 in all four quarters: every guide keeps its own curvature, so no end patch.
function ellipseCurve(): IAutoMovieViewConic.ICurve {
  return create([3, 2, 3, 2], [E, E, E, E], curvatures(NUMBER, [3, 2, 3, 2], [E, E, E, E]));
}

// The ellipse polar jet [r, dr/dphi, d2r/dphi2].
function ellipse(phi: number): [number, number, number] {
  const jet = ConstructionConicFieldOracle.ellipse([3, 0, 0], [2, 0, 0], phi);
  return [jet[0], jet[2], jet[5]];
}

test("reads the ellipse polar jet", (): void => {
  for (const phi of [0.4, 2.1, 4.2]) {
    const jet = radius(ellipseCurve(), phi);
    const [r, r1, r2] = ellipse(phi);
    assert.ok(Math.abs(jet[0] - r) < 1e-14 && Math.abs(jet[1] - r1) < 1e-12 && Math.abs(jet[2] - r2) < 1e-11, `${phi}`);
  }
});

test("throws on a failed curve", (): void => {
  assert.throws((): unknown => radius({ quarters: [], failure: "refused" }, 0.3), /failed \(refused\)/);
});
