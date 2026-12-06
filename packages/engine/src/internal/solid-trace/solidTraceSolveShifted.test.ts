import type { IAutoMovieSolidIntersection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidTraceSolveShifted } from "./solidTraceSolveShifted";

const POINT = { t: 1, face: 0, s: 2, phi: 3, y: 4, theta: 5, point: [0, 0, 0] } as unknown as IAutoMovieSolidIntersection.IPoint;

describe("solidTraceSolveShifted", () => {
  test("returns the same point for a zero shift", () => {
    assert.equal(solidTraceSolveShifted(POINT, 0, 0, 0), POINT);
  });

  test("shifts theta, phi and t into a new point", () => {
    const shifted = solidTraceSolveShifted(POINT, 10, 20, 30);
    assert.deepEqual([shifted.theta, shifted.phi, shifted.t, shifted.s, shifted.y], [15, 23, 31, 2, 4]);
    assert.equal(POINT.theta, 5);
  });
});
