import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftCompliance } from "./validateSoftCompliance";

function sink(): { out: IAutoMovieViolationAppendSink; pushed: unknown[][] } {
  const pushed: unknown[][] = [];
  return { out: { push: (...args): void => void pushed.push(args) }, pushed };
}

function domain(
  columns: number,
  rows: number,
  extra: Partial<IAutoMovieSoftBodyDomain> = {},
): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "cord",
    units: "meter",
    lattice: { columns, rows },
    solver: {
      fixedStepDuration: 0.5,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 1,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 1,
    },
    rest: [],
    mass: [],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
    ...extra,
  };
}

test("admits a domain without compliance or contact", () => {
  const { out, pushed } = sink();
  validateSoftCompliance(out, "$input", domain(1, 4));
  assert.deepEqual(pushed, []);
});

test("refuses a negative compliance of each family", () => {
  const { out, pushed } = sink();
  const sheet: IAutoMovieSoftBodyDomain = domain(2, 2);
  sheet.solver.compliance = { structural: -1, shear: 0, bend: -2 };
  validateSoftCompliance(out, "$input", sheet);
  assert.deepEqual(pushed, [
    [
      "range",
      "$input.solver.compliance.structural",
      "structural compliance must be within [0, Infinity]",
      -1,
    ],
    [
      "range",
      "$input.solver.compliance.bend",
      "bend compliance must be within [0, Infinity]",
      -2,
    ],
  ]);
});

test("refuses dihedral bending on a cord", () => {
  const { out, pushed } = sink();
  const cord: IAutoMovieSoftBodyDomain = domain(1, 4);
  cord.solver.compliance = { structural: 0, shear: 0, bend: 0, dihedral: 0 };
  validateSoftCompliance(out, "$input", cord);
  assert.deepEqual(pushed, [
    [
      "type",
      "$input.solver.compliance.dihedral",
      "dihedral bending needs a sheet of at least two columns and two rows; a cord bends through `bend`",
      0,
    ],
  ]);
});

test("refuses a non-positive thickness and a negative friction", () => {
  const { out, pushed } = sink();
  validateSoftCompliance(
    out,
    "$input",
    domain(2, 2, { contact: { thickness: 0, friction: -0.5 } }),
  );
  assert.deepEqual(pushed, [
    [
      "range",
      "$input.contact.thickness",
      "contact thickness must be within (0, Infinity]",
      0,
    ],
    [
      "range",
      "$input.contact.friction",
      "contact friction must be within [0, Infinity]",
      -0.5,
    ],
  ]);
});

test("bounds a self-colliding cord's step travel by its thickness", () => {
  const { out, pushed } = sink();
  const contact = { thickness: 0.25, friction: 0 };
  // 0.5 s at 1 m/s travels 0.5 m, a quarter metre beyond the radius.
  validateSoftCompliance(
    out,
    "$input",
    domain(1, 4, { selfCollision: true, contact }),
  );
  assert.deepEqual(pushed, [
    [
      "range",
      "$input.solver.fixedStepSeconds",
      "a cord's segment may not travel further than its radius in one step: fixedStepSeconds·referenceSpeed <= thickness (0.25), but travels 0.5",
      0.5,
      0.25,
    ],
  ]);
  const sheet = sink();
  validateSoftCompliance(
    sheet.out,
    "$input",
    domain(2, 2, { selfCollision: true, contact }),
  );
  assert.deepEqual(sheet.pushed, []);
});
