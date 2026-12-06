import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftRestCoincidence } from "./validateSoftRestCoincidence";

function sink(): { out: IAutoMovieViolationAppendSink; pushed: unknown[][] } {
  const pushed: unknown[][] = [];
  return { out: { push: (...args): void => void pushed.push(args) }, pushed };
}

function strip(rest: number[]): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "strip",
    units: "meter",
    lattice: { columns: rest.length / 3, rows: 1 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 1,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 1,
    },
    rest,
    mass: rest.filter((_, at) => at % 3 === 0).map(() => 1),
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

test("reports a coincident pair at the first particle's coordinate", () => {
  const { out, pushed } = sink();
  const domain: IAutoMovieSoftBodyDomain = strip([0, 0, 0, 2, 1, 5, 2, 1, 5]);
  validateSoftRestCoincidence(out, "$input", domain, 1, 2);
  assert.deepEqual(pushed, [
    [
      "type",
      "$input.rest[3]",
      "rest particles 1 and 2 are coincident, so the constraint between them has no direction",
      [1, 2],
    ],
  ]);
});

test("treats opposite zeros as one point", () => {
  const { out, pushed } = sink();
  validateSoftRestCoincidence(out, "$input", strip([0, -0, 0, -0, 0, -0]), 0, 1);
  assert.equal(pushed.length, 1);
});

test("admits the smallest separation along any axis", () => {
  const { out, pushed } = sink();
  const domain: IAutoMovieSoftBodyDomain = strip([
    0, 0, 0, 0, 0, 1e-150, 0, 1e-150, 1e-150, 1e-150, 1e-150, 1e-150,
  ]);
  validateSoftRestCoincidence(out, "$input", domain, 0, 1);
  validateSoftRestCoincidence(out, "$input", domain, 1, 2);
  validateSoftRestCoincidence(out, "$input", domain, 2, 3);
  assert.deepEqual(pushed, []);
});
