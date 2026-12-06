import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftBodyStep } from "./validateSoftBodyStep";

const domain: IAutoMovieSoftBodyDomain = {
  version: 1,
  id: "flag",
  units: "meter",
  lattice: { columns: 2, rows: 1 },
  solver: {
    fixedStepDuration: 0.01,
    gravity: { x: 0, y: -9.8, z: 0 },
    drag: 0,
    iterations: 1,
    stiffness: { structural: 1, shear: 1, bend: 1 },
    referenceSpeed: 1,
    maxSteps: 10,
  },
  rest: [0, 0, 0, 1, 0, 0],
  mass: [1, 1],
  anchors: [],
  states: [],
  colliders: [],
  wind: null,
  selfCollision: false,
};

test("admits every absolute step from zero through the budget", () => {
  for (const step of [0, -0, 1, 10]) validateSoftBodyStep(domain, step);
});

test("refuses a negative or fractional step", () => {
  for (const step of [-1, 0.5, 9.999])
    assert.throws(() => validateSoftBodyStep(domain, step), {
      message: `soft body "flag" cannot be seeked to step ${step}: an absolute step must be a non-negative integer`,
    });
});

test("refuses a step beyond the declared budget", () => {
  assert.throws(() => validateSoftBodyStep(domain, 11), {
    message:
      'soft body "flag" cannot be seeked to step 11: the declared budget stops at 10',
  });
});
