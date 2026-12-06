import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shortestRestLength } from "./shortestRestLength";

function sheet(
  columns: number,
  rows: number,
  rest: number[],
  pressure: IAutoMovieSoftBodyDomain["pressure"] = null,
): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "sheet",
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
    rest,
    mass: new Array<number>(columns * rows).fill(1),
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
    pressure,
  };
}

test("finds the shortest horizontal or vertical edge, never a diagonal", () => {
  // Columns 0.5 m apart, rows 2 m apart; the diagonal is longer than both.
  const rest: number[] = [0, 0, 0, 0.5, 0, 0, 0, 0, 2, 0.5, 0, 2];
  assert.equal(shortestRestLength(sheet(2, 2, rest)), 0.5);
  const tall: number[] = [0, 0, 0, 3, 0, 0, 0, 0, 0.25, 3, 0, 0.25];
  assert.equal(shortestRestLength(sheet(2, 2, tall)), 0.25);
});

test("reads Infinity without an edge or with mismatched coordinates", () => {
  assert.equal(shortestRestLength(sheet(1, 1, [0, 0, 0])), Infinity);
  assert.equal(shortestRestLength(sheet(2, 1, [0, 0, 0, 1, 0])), Infinity);
});

test("skips a sphere's collapsed pole edges but not another closure's", () => {
  // Row 0 is a pole: its three particles coincide.
  const rest: number[] = [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 2, 1, 0,
  ];
  const sphere = { amount: 1, ambient: 0, closure: "sphere" } as const;
  assert.equal(shortestRestLength(sheet(3, 2, rest, sphere)), 1);
  assert.equal(
    shortestRestLength(sheet(3, 2, rest, { ...sphere, closure: "tube" })),
    0,
  );
});
