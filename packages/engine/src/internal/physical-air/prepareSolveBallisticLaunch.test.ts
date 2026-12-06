import type {
  IAutoMovieBallisticSolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSolveBallisticLaunch } from "./prepareSolveBallisticLaunch";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const EARTH: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };

function near(actual: number, expected: number, tolerance: number = 1e-9): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`,
  );
}

/** Where the solved shot is when its stated flight time ends. */
function landing(
  solution: IAutoMovieBallisticSolution,
  gravity: IAutoMovieVector3,
): IAutoMovieVector3 {
  const t: number = solution.time;
  return {
    x: solution.velocity.x * t + 0.5 * gravity.x * t * t,
    y: solution.velocity.y * t + 0.5 * gravity.y * t * t,
    z: solution.velocity.z * t + 0.5 * gravity.z * t * t,
  };
}

describe("prepareSolveBallisticLaunch", () => {
  test("refuses a non-positive speed", () => {
    assert.equal(prepareSolveBallisticLaunch(ORIGIN, 0, EARTH, "direct")({ x: 1, y: 0, z: 0 }), null);
  });

  test("fires down the sightline without gravity", () => {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const solve = prepareSolveBallisticLaunch(ORIGIN, 5, zero, "direct");
    const solution: IAutoMovieBallisticSolution | null = solve({ x: 3, y: 4, z: 0 });
    assert.ok(solution !== null);
    near(solution.velocity.x, 3);
    near(solution.velocity.y, 4);
    near(solution.time, 1);
    assert.equal(solve(ORIGIN), null);
  });

  test("launches at 45 degrees at the maximum range v^2/g", () => {
    // Range equation: R = v² sin 2θ / g; R = v²/g has the single root θ = 45°.
    const g: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };
    const solution = prepareSolveBallisticLaunch(ORIGIN, 10, g, "direct")({ x: 10, y: 0, z: 0 });
    assert.ok(solution !== null);
    near(solution.velocity.x, 10 / Math.SQRT2);
    near(solution.velocity.y, 10 / Math.SQRT2);
    near(solution.time, Math.SQRT2);
  });

  test("lands both arcs on an elevated target, the high one later", () => {
    const target: IAutoMovieVector3 = { x: 20, y: 5, z: -7 };
    const direct = prepareSolveBallisticLaunch(ORIGIN, 25, EARTH, "direct")(target);
    const high = prepareSolveBallisticLaunch(ORIGIN, 25, EARTH, "high")(target);
    assert.ok(direct !== null && high !== null);
    for (const solution of [direct, high]) {
      const at: IAutoMovieVector3 = landing(solution, EARTH);
      near(at.x, target.x, 1e-9);
      near(at.y, target.y, 1e-9);
      near(at.z, target.z, 1e-9);
      near(Math.hypot(solution.velocity.x, solution.velocity.y, solution.velocity.z), 25);
    }
    assert.ok(high.time > direct.time);
  });

  test("refuses a target beyond the speed's reach", () => {
    assert.equal(prepareSolveBallisticLaunch(ORIGIN, 5, EARTH, "direct")({ x: 100, y: 0, z: 0 }), null);
  });

  test("picks the vertical crossings by arc", () => {
    // ½·g·t² − v·t + h = 0 with g = 10, v = ±20.
    const g: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };
    const above: IAutoMovieVector3 = { x: 0, y: 5, z: 0 };
    const below: IAutoMovieVector3 = { x: 0, y: -5, z: 0 };
    const direct = prepareSolveBallisticLaunch(ORIGIN, 20, g, "direct");
    const high = prepareSolveBallisticLaunch(ORIGIN, 20, g, "high");

    const rising = direct(above);
    assert.ok(rising !== null);
    near(rising.time, 2 - Math.sqrt(3));
    for (const [axis, value] of [["x", 0], ["y", 20], ["z", 0]] as const) near(rising.velocity[axis], value);
    const falling = high(above);
    assert.ok(falling !== null);
    near(falling.time, 2 + Math.sqrt(3));

    const downward = direct(below);
    assert.ok(downward !== null);
    near(downward.time, Math.sqrt(5) - 2);
    for (const [axis, value] of [["x", 0], ["y", -20], ["z", 0]] as const) near(downward.velocity[axis], value);
    const lobbed = high(below);
    assert.ok(lobbed !== null);
    near(lobbed.time, 2 + Math.sqrt(5));
    for (const [axis, value] of [["x", 0], ["y", 20], ["z", 0]] as const) near(lobbed.velocity[axis], value);
  });

  test("refuses a vertical target above the apex", () => {
    // Apex height v²/(2g) = 400/20 = 20 m.
    const g: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };
    assert.equal(prepareSolveBallisticLaunch(ORIGIN, 20, g, "direct")({ x: 0, y: 21, z: 0 }), null);
  });
});
