import assert from "node:assert/strict";
import { test } from "vitest";

import { humanSuprasternaleForward } from "./humanSuprasternaleForward";

test.each([["female", 344], ["male", 353]] as const)("the %s notch uses the horizontal leg of the shoulder triangle", (sex, distance) => {
  // A breadth of 1000 leaves the surveyed proportion in thousandths. A 3:4:5 triangle
  // gives a horizontal leg independent of how the body is placed above the floor.
  const forward = (down: number) => humanSuprasternaleForward({
    sex, biacromialBreadth: 1000, cervicaleHeight: 1500, suprasternaleHeight: 1500 - down,
  });
  assert.ok(Math.abs(forward(distance * 3 / 5) - distance * 4 / 5) < 1e-9);
  assert.equal(forward(distance), 0);
  // Outside the measured span the estimated offset cannot run behind cervicale.
  assert.equal(forward(distance + 1), 0);
});
