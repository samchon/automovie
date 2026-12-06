import type {
  IAutoMovieSoftAerodynamics,
  IAutoMovieSoftBodyDomain,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftAerodynamics } from "./validateSoftAerodynamics";

function sink(): { out: IAutoMovieViolationAppendSink; pushed: unknown[][] } {
  const pushed: unknown[][] = [];
  return {
    out: { push: (...args): void => void pushed.push(args) },
    pushed,
  };
}

/** A still 2 x 2 sheet carrying the given aerodynamics. */
function sheet(
  aerodynamics: IAutoMovieSoftAerodynamics | null,
  columns: number = 2,
  rows: number = 2,
): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "flag",
    units: "meter",
    lattice: { columns, rows },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 100,
    },
    rest: new Array<number>(columns * rows * 3).fill(0),
    mass: new Array<number>(columns * rows).fill(1),
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
    aerodynamics,
  };
}

function aero(
  partial: Partial<IAutoMovieSoftAerodynamics> = {},
): IAutoMovieSoftAerodynamics {
  return {
    wind: { mean: { x: 3, y: 0, z: 0 } },
    drag: 1,
    lift: 0.5,
    twoSided: true,
    ...partial,
  };
}

test("admits a domain without aerodynamics and a well-formed sheet", () => {
  for (const domain of [sheet(null), sheet(aero()), sheet(aero({ drag: 0, lift: 0 }))]) {
    const { out, pushed } = sink();
    validateSoftAerodynamics(out, "$", domain);
    assert.deepEqual(pushed, []);
  }
});

test("admits a single row or column when the domain has no aerodynamics", () => {
  const { out, pushed } = sink();
  validateSoftAerodynamics(out, "$", sheet(null, 2, 1));
  assert.deepEqual(pushed, []);
});

test("refuses aerodynamics on a lattice narrower than a sheet", () => {
  for (const [columns, rows] of [
    [1, 2],
    [2, 1],
  ] as const) {
    const { out, pushed } = sink();
    validateSoftAerodynamics(out, "$", sheet(aero(), columns, rows));
    assert.deepEqual(pushed, [
      [
        "range",
        "$.lattice",
        "aerodynamics needs a sheet with at least two columns and two rows",
        { columns, rows },
      ],
    ]);
  }
});

test("refuses a negative drag or lift coefficient by name", () => {
  const { out, pushed } = sink();
  validateSoftAerodynamics(out, "$", sheet(aero({ drag: -1, lift: -0.25 })));
  assert.deepEqual(pushed, [
    [
      "range",
      "$.aerodynamics.drag",
      "aerodynamic drag coefficient must be within [0, Infinity]",
      -1,
    ],
    [
      "range",
      "$.aerodynamics.lift",
      "aerodynamic lift coefficient must be within [0, Infinity]",
      -0.25,
    ],
  ]);
});

test("refuses an inadmissible wind at its axis with the field's fix", () => {
  const { out, pushed } = sink();
  validateSoftAerodynamics(
    out,
    "$",
    sheet(
      aero({
        wind: { mean: { x: 3, y: 0, z: 0 }, shear: { height: 0, exponent: 0.2 } },
      }),
    ),
  );
  assert.deepEqual(pushed, [
    [
      "range",
      "$.aerodynamics.wind.shear.height",
      "Give a positive reference height in metres.",
      0,
    ],
  ]);
});
