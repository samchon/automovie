import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveMovingLaunch } from "./solveMovingLaunch";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`,
  );
}

const crossing = (t: number): IAutoMovieVector3 => ({ x: 10, y: t, z: 0 });

describe("solveMovingLaunch", () => {
  test("refuses a non-positive speed or no iterations", () => {
    assert.equal(solveMovingLaunch(ORIGIN, crossing, 0, ZERO, "direct", 8), null);
    assert.equal(solveMovingLaunch(ORIGIN, crossing, 10, ZERO, "direct", 0), null);
  });

  test("meets a crossing target where the shot and target arrive together", () => {
    // Without gravity |(10, t)| = 10·t gives t = 10/√99.
    const solution = solveMovingLaunch(ORIGIN, crossing, 10, ZERO, "direct", 32);
    assert.ok(solution !== null);
    const t: number = 10 / Math.sqrt(99);
    near(solution.time, t, 1e-6);
    near(solution.velocity.x * solution.time, 10, 1e-5);
    near(solution.velocity.y * solution.time, t, 1e-5);
  });

  test("keeps the closest lead when the iteration budget ends early", () => {
    const one = solveMovingLaunch(ORIGIN, crossing, 10, ZERO, "direct", 1);
    assert.ok(one !== null);
    // The first iterate aims at the target's position after the 1 s sightline time.
    near(one.time, Math.hypot(10, 1) / 10, 1e-12);
  });

  test("refuses a target that runs out of range", () => {
    const earth: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };
    const fleeing = (t: number): IAutoMovieVector3 => ({ x: 5 + 100 * t, y: 0, z: 0 });
    assert.equal(solveMovingLaunch(ORIGIN, fleeing, 10, earth, "direct", 16), null);
  });
});
