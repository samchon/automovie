import assert from "node:assert/strict";
import { test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "./create";
import { selectPiece } from "./selectPiece";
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

test("reduces a phase to its quarter, local angle and distance to the quarter end", (): void => {
  const curve = ellipseCurve();
  const at = (phi: number) => selectPiece(curve, phi)!;
  assert.deepEqual([at(0).q, at(0).local, at(0).toEnd], [0, 0, Math.PI / 2]);
  assert.equal(at(Math.PI / 2 + 0.25).q, 1);
  assert.ok(Math.abs(at(Math.PI / 2 + 0.25).local - 0.25) < 1e-15);
  assert.equal(at(2 * Math.PI + 0.25).q, 0);
  // A negative phase counts back from the end of the last quarter.
  const back = at(-0.25);
  assert.equal(back.q, 3);
  assert.equal(back.toEnd, 0.25);
  assert.equal(back.local, Math.PI / 2 - 0.25);
  assert.deepEqual([at(-Math.PI / 2).q, at(-Math.PI / 2).local], [3, 0]);
  assert.equal(at(0.25).kind, "conic");
});

test("selects a G2 end inside its angle and the conic elsewhere", (): void => {
  const curve = asymmetricCurve();
  for (let q: number = 0; q < 4; q++) {
    const arc = curve.quarters[q]!;
    const base: number = (q * Math.PI) / 2;
    if (arc.start !== null) {
      assert.equal(selectPiece(curve, base + arc.start.angle / 2)!.kind, "start");
      assert.equal(selectPiece(curve, base + arc.start.angle)!.kind, "conic");
    }
    if (arc.end !== null) assert.equal(selectPiece(curve, base + Math.PI / 2 - arc.end.angle / 2)!.kind, "end");
    // A guide phase always reads its prepared guide, never a patch.
    assert.equal(selectPiece(curve, base)!.kind, "conic");
  }
});

test("selects nothing on a failed curve", (): void => {
  assert.equal(selectPiece({ quarters: [], failure: "refused" }, 0.3), null);
});
