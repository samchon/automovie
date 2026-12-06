import type { IAutoMovieViewConic } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { samples } from "./samples";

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

test("samples the ellipse at increasing phases inside one turn", (): void => {
  const observed = samples(ellipseCurve());
  // Four guides and fifteen interior native turns per quarter.
  assert.equal(observed.length, 4 * 16);
  for (const quarter of [0, 1, 2, 3]) assert.ok(observed.some((guide) => guide.angle === (quarter * Math.PI) / 2));
  for (let i: number = 0; i < observed.length; i++) {
    const guide = observed[i]!;
    if (i > 0) assert.ok(guide.angle > observed[i - 1]!.angle);
    assert.ok(guide.angle >= 0 && guide.angle < 2 * Math.PI);
    const [r, r1] = ellipse(guide.angle);
    assert.ok(Math.abs(guide.value - r) < 1e-14 && Math.abs(guide.slope - r1) < 1e-12, `${guide.angle}`);
  }
});

test("adds each G2 joint angle", (): void => {
  const curve = asymmetricCurve();
  const angles: number[] = samples(curve).map((guide) => guide.angle);
  curve.quarters.forEach((arc, q) => {
    if (arc.start !== null) assert.ok(angles.includes((q * Math.PI) / 2 + arc.start.angle));
    if (arc.end !== null) assert.ok(angles.includes((q * Math.PI) / 2 + (Math.PI / 2 - arc.end.angle)));
  });
});

test("samples nothing on a failed curve", (): void => {
  assert.deepEqual(samples({ quarters: [], failure: "refused" }), []);
});
