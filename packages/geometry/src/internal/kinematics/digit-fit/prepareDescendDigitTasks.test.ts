import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import { prepareDescendDigitTasks } from "./prepareDescendDigitTasks";

const identity = (x: readonly number[]): number[] => [...x];

describe("prepareDescendDigitTasks", () => {
  test("reports every typed termination kind with exact telemetry", () => {
    // 1. admitted
    const admittedSolve = prepareDescendDigitTasks(1, identity);
    const admitted = admittedSolve({
      start: [0.02],
      read: ([x]) => ({ primary: [x!], secondary: [], jacobian: () => [[1]] }),
      admitted: (_x, r) => Math.abs(r.primary[0]!) <= 0.05,
      tolerance: () => 0,
      skipFinalJacobian: true,
    });
    assert.equal(admitted.termination, "admitted");
    assert.equal(admitted.singular, false);
    assert.equal(admitted.metrics.jacobianAssemblies, 0);
    assert.equal(admitted.metrics.residualEvaluations, 1);

    // 2. tolerance
    const tolerance = admittedSolve({
      start: [0.02],
      read: ([x]) => ({ primary: [x!], secondary: [], jacobian: () => [[1]] }),
      stopAtTolerance: true,
      tolerance: () => 0.05,
    });
    assert.equal(tolerance.termination, "tolerance");
    assert.equal(tolerance.metrics.iterations, 0);

    // 3. gradient
    const gradient = admittedSolve({
      start: [0],
      read: ([x]) => ({ primary: [x!], secondary: [], jacobian: () => [[1]] }),
      tolerance: () => 0,
    });
    assert.equal(gradient.termination, "gradient");
    assert.equal(gradient.metrics.maxProjectedGradient, 0);

    // 4. parameter
    const parameter = admittedSolve({
      start: [1],
      read: ([x]) => ({ primary: [x!], secondary: [], jacobian: () => [[1]] }),
      tolerance: () => 0,
      parameterTolerance: 1e-3,
      functionTolerance: 0,
      gradientTolerance: 0,
    });
    assert.equal(parameter.termination, "parameter");
    assert.ok(Math.abs(parameter.values[0]!) <= 1e-3);

    // 5. function
    const fnStop = admittedSolve({
      start: [0.1],
      read: ([x]) => ({
        primary: [Math.sqrt(1 + x! * x!)],
        secondary: [],
        jacobian: () => [[x! / Math.sqrt(1 + x! * x!)]],
      }),
      tolerance: () => 0,
      functionTolerance: 0.5,
      parameterTolerance: 0,
      gradientTolerance: 0,
      skipFinalJacobian: true,
    });
    assert.equal(fnStop.termination, "function");
    assert.equal(fnStop.metrics.jacobianAssemblies, 1);
    assert.ok(fnStop.metrics.acceptedSteps >= 1);

    // 6. minRadius (always rejects because supplied Jacobian points the wrong way)
    const minRad = admittedSolve({
      start: [1],
      read: ([x]) => ({
        primary: [x!],
        secondary: [],
        jacobian: () => [[-1]],
      }),
      tolerance: () => 0,
      initialRadius: 1,
      minRadius: 1e-4,
      maxIterations: 50,
    });
    assert.equal(minRad.termination, "minRadius");
    assert.ok(minRad.metrics.finalRadius <= 1e-4);
    assert.equal(minRad.metrics.acceptedSteps, 0);
    assert.ok(minRad.metrics.rejectedSteps >= 3);

    // 7. emptyFreeSet (variable pinned at lower bound with positive gradient)
    const boundedSolve = prepareDescendDigitTasks(1, ([x]) => [Math.max(0, x!)]);
    const emptyFree = boundedSolve({
      start: [0],
      read: ([x]) => ({ primary: [x! + 1], secondary: [], jacobian: () => [[1]] }),
      tolerance: () => 0,
    });
    assert.equal(emptyFree.termination, "emptyFreeSet");

    // 8. maxIterations
    const capped = admittedSolve({
      start: [10],
      read: ([x]) => ({ primary: [x!], secondary: [], jacobian: () => [[1]] }),
      tolerance: () => 0,
      initialRadius: 1e-2,
      maxIterations: 2,
      functionTolerance: 0,
      parameterTolerance: 0,
      gradientTolerance: 0,
    });
    assert.equal(capped.termination, "maxIterations");
    assert.equal(capped.metrics.iterations, 2);

    // 9. singular (overflowing Jacobian breaks linear solve repeatedly)
    const singular = admittedSolve({
      start: [1],
      read: () => ({ primary: [1], secondary: [], jacobian: () => [[1e200]] }),
      tolerance: () => 0,
      maxConsecutiveInvalidSteps: 3,
      maxIterations: 20,
    });
    assert.equal(singular.termination, "singular");
    assert.equal(singular.singular, true);
    assert.equal(singular.metrics.rejectedSteps, 3);

    // 10. nonfinite (residual overflows binary64)
    const nonfinite = admittedSolve({
      start: [1],
      read: () => ({ primary: [Infinity], secondary: [] }),
      tolerance: () => 0,
    });
    assert.equal(nonfinite.termination, "nonfinite");
    assert.equal(nonfinite.singular, false);
  });

  test("matches Ceres StepAccepted and StepRejected radius scaling and minRelativeDecrease rejection", () => {
    // Follows Ceres 70d6efc7c7 levenberg_marquardt_strategy_test.cc:78-111:
    // On an exact quadratic r(x) = x with initialRadius = 2.0 and J = [[1]],
    // rho = 1.0 => radius scales by 1 / max(1/3, 1 - (2*1 - 1)^3) = 3.0.
    const solve = prepareDescendDigitTasks(1, identity);
    const oneStep = solve({
      start: [1],
      read: ([x]) => ({ primary: [x!], secondary: [], jacobian: () => [[1]] }),
      tolerance: () => 0,
      initialRadius: 2,
      maxRadius: 20,
      maxIterations: 1,
      functionTolerance: 0,
      parameterTolerance: 0,
      gradientTolerance: 0,
      skipFinalJacobian: true,
    });
    assert.equal(oneStep.metrics.acceptedSteps, 1);
    assert.ok(Math.abs(oneStep.metrics.finalGainRatio! - 1) <= 1e-12);
    assert.ok(Math.abs(oneStep.metrics.finalRadius - 6) <= 1e-12);

    // Poor gain ratio (rho <= 1e-3) is rejected even when cost slightly decreases.
    // r(x) = [1 - 1e-5 * x], supplied J = [[-1]] so predicted decrease >> actual decrease.
    const rejectLowRho = solve({
      start: [0],
      read: ([x]) => ({
        primary: [1 - 1e-5 * x!],
        secondary: [],
        jacobian: () => [[-1]],
      }),
      tolerance: () => 0,
      initialRadius: 2,
      minRelativeDecrease: 1e-3,
      maxIterations: 2,
    });
    assert.equal(rejectLowRho.metrics.acceptedSteps, 0);
    assert.equal(rejectLowRho.metrics.rejectedSteps, 2);
    // StepRejected twice from radius = 2: 2/2 = 1.0, then 1.0/4 = 0.25.
    assert.ok(Math.abs(rejectLowRho.metrics.finalRadius - 0.25) <= 1e-12);
  });

  test("Marquardt diagonal scaling handles mixed units and non-scalar Chiaverini null space", () => {
    // Variable 0 in metres (scale 1), variable 1 in degrees (scale 1e-2).
    // Primary constraint: x0 + 0.01 * x1 = 1 (1 row, 2 vars -> 1-D null space).
    // Secondary objective: x0 = 0.2, x1 = 0 (minimized in the null space of primary).
    // Exact null-space minimizer of (x0 - 0.2)^2 + (0.01 * x1)^2 subject to x0 + 0.01*x1 = 1:
    // Let u = 0.01 * x1 = 1 - x0. Minimize (x0 - 0.2)^2 + (1 - x0)^2 => x0 = 0.6, u = 0.4 => x1 = 40.
    const solve = prepareDescendDigitTasks(2, identity);
    const res = solve({
      start: [0, 0],
      read: ([x0, x1]): IAutoMovieFitDigitDescent.IReading => ({
        primary: [x0! + 0.01 * x1! - 1],
        secondary: [x0! - 0.2, 0.01 * x1!],
        jacobian: () => [
          [1, 0.01],
          [1, 0],
          [0, 0.01],
        ],
      }),
      secondaryAfterPrimary: true,
      tolerance: () => 1e-6,
      maxIterations: 50,
    });
    assert.ok(Math.abs(res.primary[0]!) <= 1e-6, `primary ${res.primary[0]}`);
    assert.ok(Math.abs(res.values[0]! - 0.6) <= 1e-4, `x0 ${res.values[0]}`);
    assert.ok(Math.abs(res.values[1]! - 40) <= 1e-2, `x1 ${res.values[1]}`);
  });

  test("active-set inequalities stay silent in the interior and activate when violated", () => {
    const solve = prepareDescendDigitTasks(2, identity);
    // Primary pulls toward (0, 0), inequality requires x0 + x1 >= 2 => c(x) = 2 - x0 - x1 <= 0.
    // Unconstrained optimum (0, 0) violates c; constrained optimum is (1, 1) with c = 0.
    // Wait: primary residual is [x0, x1] (unreachable with c <= 0), so test a feasible underdetermined
    // primary x0 - x1 = 0 with inequality c = 2 - x0 - x1 <= 0 and secondary pulling toward (0, 0).
    // Exact solution: x0 = x1 = 1 (primary = 0, c = 0, secondary minimal on feasible set).
    const active = solve({
      start: [0, 0],
      read: ([x0, x1]): IAutoMovieFitDigitDescent.IReading => ({
        primary: [x0! - x1!],
        inequalities: [2 - x0! - x1!],
        secondary: [x0!, x1!],
        jacobian: () => [
          [1, -1],
          [-1, -1],
          [1, 0],
          [0, 1],
        ],
      }),
      secondaryAfterPrimary: true,
      tolerance: () => 1e-6,
      maxIterations: 50,
    });
    assert.ok(Math.abs(active.primary[0]!) <= 1e-5, `primary ${active.primary[0]}`);
    assert.ok(active.metrics.maxInequalityViolation <= 1e-5, `ineq ${active.metrics.maxInequalityViolation}`);
    assert.ok(Math.abs(active.values[0]! - 1) <= 1e-3, `x0 ${active.values[0]}`);
    assert.ok(Math.abs(active.values[1]! - 1) <= 1e-3, `x1 ${active.values[1]}`);

    // Satisfied interior inequality c = -10 - x0 <= 0 must produce zero distortion on primary x0 = 3.
    const interior = solve({
      start: [0, 0],
      read: ([x0, x1]): IAutoMovieFitDigitDescent.IReading => ({
        primary: [x0! - 3, x1! - 4],
        inequalities: [-10 - x0!],
        secondary: [],
        jacobian: () => [
          [1, 0],
          [0, 1],
          [-1, 0],
        ],
      }),
      tolerance: () => 1e-6,
      maxIterations: 20,
    });
    assert.ok(Math.abs(interior.values[0]! - 3) <= 1e-6);
    assert.ok(Math.abs(interior.values[1]! - 4) <= 1e-6);
    assert.equal(interior.metrics.maxInequalityViolation, 0);
  });
});
