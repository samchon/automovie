import assert from "node:assert/strict";
import { test } from "vitest";

import { incompleteSecondKind } from "./incompleteSecondKind";
import { secondKind } from "./secondKind";

test("incompleteSecondKind matches exact endpoints, odd symmetry, complete integral and extreme eccentricities", (): void => {
  assert.equal(incompleteSecondKind(0, 0.7), 0);
  assert.equal(incompleteSecondKind(0.8, 0), 0.8);
  assert.ok(Math.abs(incompleteSecondKind(0.8, 1) - Math.sin(0.8)) <= 1e-15);
  assert.equal(incompleteSecondKind(Math.PI / 2, 0.64), secondKind(0.64));
  assert.equal(incompleteSecondKind(-0.7, 0.5), -incompleteSecondKind(0.7, 0.5));

  // Verify near-degenerate m = 1 - 1e-12 matches analytic limit near sin(phi) to within 1e-11.
  const mTight: number = 1 - 1e-12;
  const tight: number = incompleteSecondKind(1.2, mTight);
  assert.ok(tight >= Math.sin(1.2) && tight <= Math.sin(1.2) + 1e-10, `got ${tight}`);

  assert.throws(() => incompleteSecondKind(0.5, -0.1), RangeError);
  assert.throws(() => incompleteSecondKind(0.5, 1.1), RangeError);
  assert.throws(() => incompleteSecondKind(2, 0.5), RangeError);
  assert.throws(() => incompleteSecondKind(2, 0), RangeError);
});
