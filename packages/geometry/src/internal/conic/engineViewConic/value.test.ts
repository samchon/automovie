import assert from "node:assert/strict";
import { test } from "vitest";

import { ConstructionConicFieldOracle } from "../../test/engine/construction/ConstructionConicFieldOracle";
import { readMissingGeometryRefusal } from "../../test/engine/geometry/readMissingGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { read } from "./read";
import { value } from "./value";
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

test("reads the ellipse radius and the guide extent", (): void => {
  for (const phi of [0.2, 1, 2.5, 3.9, 6])
    assert.ok(Math.abs(requireGeometryValue(value(ellipseCurve(), phi)) - ellipse(phi)[0]) < 1e-14);
  assert.equal(requireGeometryValue(value(asymmetricCurve(), Math.PI)), 4);
});

test("reads the radius of the full ray on every piece of an asymmetric curve", (): void => {
  const curve = asymmetricCurve();
  const kinds: Set<string> = new Set();
  curve.quarters.forEach((arc, q: number): void => {
    const base: number = (q * Math.PI) / 2;
    const phases: number[] = [
      base,
      base + 0.7,
      ...(arc.start === null ? [] : [base + arc.start.angle / 2]),
      ...(arc.end === null ? [] : [base + Math.PI / 2 - arc.end.angle / 2]),
    ];
    for (const phi of phases) {
      const ray = read(curve, phi)!;
      kinds.add(ray.kind);
      assert.ok(Math.abs(requireGeometryValue(value(curve, phi)) - ray.radial[0]) < 1e-14, `${ray.kind} ${phi}`);
    }
  });
  assert.deepEqual([...kinds].sort(), ["conic", "end", "start"]);
});

test("preserves a failed curve's reason", (): void => {
  assert.match(
    readMissingGeometryRefusal(value({ quarters: [], failure: "refused" }, 0.3)),
    /failed \(refused\)/,
  );
});
