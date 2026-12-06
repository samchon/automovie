import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { clearsOverheadSweep } from "./clearsOverheadSweep";

test("finds an interior obstruction after safe endpoint and midpoint samples", (): void => {
  // A point moving from 0 to 1 passes the obstacle centred at 1/4 metre.
  const gap = (ratio: number): number => Math.abs(ratio - 0.25) - 0.02;
  assert.ok(gap(0) > 0 && gap(0.5) > 0 && gap(1) > 0);
  assert.equal(clearsOverheadSweep(gap, 1, 0), false);
});

test("certifies a translating point that clears the required margin", (): void => {
  const gap = (ratio: number): number => Math.abs(ratio - 0.25) + 0.01;
  assert.equal(clearsOverheadSweep(gap, 1, 0.005), true);
});

test("admits a stationary sweep exactly at its clearance threshold", (): void => {
  assert.equal(clearsOverheadSweep(() => 0.02, 0, 0.02), true);
  assert.equal(clearsOverheadSweep(() => 0.019, 0, 0.02), false);
});
