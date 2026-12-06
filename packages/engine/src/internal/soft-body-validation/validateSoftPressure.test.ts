import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftPressure } from "./validateSoftPressure";

function sink(): { out: IAutoMovieViolationAppendSink; pushed: unknown[][] } {
  const pushed: unknown[][] = [];
  return { out: { push: (...args): void => void pushed.push(args) }, pushed };
}

function balloon(
  columns: number,
  rows: number,
  pressure: IAutoMovieSoftBodyDomain["pressure"],
): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "balloon",
    units: "meter",
    lattice: { columns, rows },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 1,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 1,
    },
    // Too few coordinates for the volume check, which is not under test.
    rest: [],
    mass: [],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
    pressure,
  };
}

test("admits a domain without pressure", () => {
  const { out, pushed } = sink();
  validateSoftPressure(out, "$input", balloon(1, 1, null));
  assert.deepEqual(pushed, []);
});

test("refuses a negative gas amount or ambient pressure", () => {
  const { out, pushed } = sink();
  validateSoftPressure(
    out,
    "$input",
    balloon(4, 3, { amount: -1, ambient: -2, closure: "tube" }),
  );
  assert.deepEqual(pushed, [
    [
      "range",
      "$input.pressure.amount",
      "gas amount times temperature and gas constant must be within [0, Infinity]",
      -1,
    ],
    [
      "range",
      "$input.pressure.ambient",
      "ambient pressure must be within [0, Infinity]",
      -2,
    ],
  ]);
});

test("refuses a lattice too small for its closure", () => {
  const tube = sink();
  const small = balloon(2, 2, { amount: 1, ambient: 0, closure: "tube" });
  validateSoftPressure(tube.out, "$input", small);
  assert.deepEqual(tube.pushed, [
    [
      "range",
      "$input.lattice",
      "a pressure tube needs at least three columns and 2 rows",
      small.lattice,
    ],
  ]);
  const sphere = sink();
  validateSoftPressure(
    sphere.out,
    "$input",
    balloon(3, 2, { amount: 1, ambient: 0, closure: "sphere" }),
  );
  assert.equal(
    sphere.pushed[0]![2],
    "a pressure sphere needs at least three columns and 3 rows",
  );
  const enough = sink();
  validateSoftPressure(
    enough.out,
    "$input",
    balloon(3, 2, { amount: 1, ambient: 0, closure: "tube" }),
  );
  assert.deepEqual(enough.pushed, []);
});
