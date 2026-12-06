import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyTravelNumber } from "./softBodyTravelNumber";

function strip(
  rest: number[],
  fixedStepDuration: number,
  referenceSpeed: number,
): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "strip",
    units: "meter",
    lattice: { columns: rest.length / 3, rows: 1 },
    solver: {
      fixedStepDuration,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 1,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed,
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

test("divides one step's declared travel by the shortest rest edge", () => {
  // The shorter edge is 0.5 m; 0.25 s at 4 m/s travels 1 m.
  assert.equal(softBodyTravelNumber(strip([0, 0, 0, 2, 0, 0, 2.5, 0, 0], 0.25, 4)), 2);
});

test("reads zero for a lattice without a structural edge", () => {
  assert.equal(softBodyTravelNumber(strip([0, 0, 0], 0.25, 4)), 0);
});
