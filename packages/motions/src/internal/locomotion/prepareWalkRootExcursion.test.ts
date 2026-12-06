import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkRootExcursion } from "./prepareWalkRootExcursion";

test("lifts the hip by the vaulting leg's sagitta over half the step", () => {
  // A 1 m leg over a 1.2 m step stands sqrt(1 − 0.6²) = 0.8 m at mid-stance.
  const excursion: (step: number) => number = prepareWalkRootExcursion(1);
  assert.ok(Math.abs(excursion(1.2) - 0.2) <= 1e-12);
  assert.equal(excursion(0), 0);
  assert.equal(excursion(2), 1);
});
