import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fluidCourantNumber } from "./fluidCourantNumber";

function pond(
  dt: number,
  gravity: number,
  referenceDepth: number,
  cellX: number,
  cellZ: number,
): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pond",
    units: "meter",
    grid: { columns: 1, rows: 1, cellX, cellZ, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: dt,
      gravity,
      drag: 0,
      dryDepth: 0,
      referenceDepth,
      maxSteps: 10,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: [0],
    depth: [0],
    solid: [false],
    sources: [],
    drains: [],
    sprays: [],
  };
}

test("evaluates dt sqrt(g H) sqrt(1/dx² + 1/dz²) directly for moderate operands", () => {
  // sqrt(10 * 0.1) = 1 and sqrt(1 + 1) = sqrt(2).
  assert.equal(fluidCourantNumber(pond(0.1, 10, 0.1, 1, 1)), 0.1 * Math.SQRT2);
  // sqrt(1/4 + 1/4) = sqrt(1/2).
  assert.equal(fluidCourantNumber(pond(1, 1, 1, 2, 2)), Math.SQRT1_2);
});

test("scales a cell size whose square underflows", () => {
  // Directly, (2^-600)^2 underflows to 0 and the norm reads Infinity.
  assert.equal(
    fluidCourantNumber(pond(1, 1, 1, 2 ** -600, 2 ** -600)),
    Math.SQRT2 * 2 ** 600,
  );
});

test("scales a tiny step into an exact power of two", () => {
  assert.equal(fluidCourantNumber(pond(2 ** -200, 1, 1, 1, 1)), Math.SQRT2 * 2 ** -200);
});

test("evaluates nonpositive and infinite operands directly", () => {
  assert.equal(fluidCourantNumber(pond(0, 1, 1, 1, 1)), 0);
  assert.equal(fluidCourantNumber(pond(Infinity, 1, 1, 1, 1)), Infinity);
});
