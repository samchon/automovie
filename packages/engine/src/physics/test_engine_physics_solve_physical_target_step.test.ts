import { AutoMovieEnginePhysics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_physics_solve_physical_target_step(): void {
  function solve(error: number, minimum: number, maximum: number): number[] {
    return AutoMovieEnginePhysics.solvePhysicalTargetStep({
      columns: [[1], [1]],
      errors: [error],
      coordinates: [
        { value: 0, minimum, maximum },
        { value: 0, minimum: -2, maximum: 2 },
      ],
      damping: 0.001,
    });
  }
  const free: number[] = solve(1, -2, 2);
  const lower: number[] = solve(1, 0, 2);
  const upper: number[] = solve(-1, -2, 0);
  assert.ok(
    Math.abs(free[0]! + 0.5) < STEP && Math.abs(free[1]! + 0.5) < STEP,
    "free equal columns share the correction",
  );
  assert.ok(
    lower[0] === 0 && Math.abs(lower[1]! + 1) < STEP,
    "lower bound redirects the full correction to the free variable",
  );
  assert.ok(
    upper[0] === 0 && Math.abs(upper[1]! - 1) < STEP,
    "upper bound redirects the opposite correction",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.solvePhysicalTargetStep({
    columns: [[1]],
    errors: [1],
    coordinates: [{ value: 0, minimum: 0, maximum: 0 }],
    damping: 0.001,
}),
    [0],
    "a fixed-only system has no search direction",
  );
  const sparse: number[] = AutoMovieEnginePhysics.solvePhysicalTargetStep({
    columns: [
      [1, 0, 0],
      [1, 0, 0],
      [0, 0, 0],
    ],
    errors: [1, 100, -100],
    coordinates: Array.from(
      { length: 3 },
      (): { value: number; minimum: number; maximum: number } => ({
        value: 0,
        minimum: -2,
        maximum: 2,
      }),
    ),
    damping: 0.001,
  });
  assert.deepEqual(
    sparse,
    [...free, 0],
    "constant residuals and zero columns do not alter the free update",
  );
}

/**
 * How far a projected target step may stand from its closed form, in the step's
 * own units: the damped least-squares step is biased by its damping, which this
 * bound admits at ten parts per million.
 */
const STEP: number = 1e-5;
