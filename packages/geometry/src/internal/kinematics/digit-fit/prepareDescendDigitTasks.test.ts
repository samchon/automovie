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

  test("evaluates rho on the projected displacement when a box bound clips the step", () => {
    // x0 is bounded in [0, 1], x1 is unbounded.
    // Primary: r = [x0 + x1 - 15, 0.01 * (x0 - 10)].
    // Starting at [0.9999, 0], the unprojected Gauss-Newton step shoots x0 -> 10,
    // which project() clips to 1.0 (dx0 = 0.0001). Measuring predictedDecrease on
    // the projected step accepts the bound-hit move and slides x1 -> 14 cleanly.
    const projectBox = (v: readonly number[]): number[] => [
      Math.max(0, Math.min(1, v[0]!)),
      v[1]!,
    ];
    const solve = prepareDescendDigitTasks(2, projectBox);
    const res = solve({
      start: [0.9999, 0],
      read: ([x0, x1]): IAutoMovieFitDigitDescent.IReading => ({
        primary: [x0! + x1! - 15, 0.01 * (x0! - 10)],
        secondary: [],
        jacobian: () => [
          [1, 1],
          [0.01, 0],
        ],
      }),
      tolerance: () => 1e-6,
      maxIterations: 20,
    });
    assert.ok(Math.abs(res.values[0]! - 1) <= 1e-6, `x0=${res.values[0]}`);
    assert.ok(Math.abs(res.values[1]! - 14) <= 1e-5, `x1=${res.values[1]}`);
    assert.ok(Math.abs(res.primary[0]!) <= 1e-5, `r0=${res.primary[0]}`);
    assert.ok(res.metrics.iterations <= 10, `iterations=${res.metrics.iterations}`);
  });

  test("invokes Ceres EvaluationCallback once per unique point and reuses accepted trial state", () => {
    const events: {
      readonly x: number;
      readonly needJacobian: boolean;
      readonly isNewPoint: boolean;
    }[] = [];
    let fkCount: number = 0;
    let cachedX: number = 0;
    let cachedSin: number = 0;
    let cachedCos: number = 0;
    const solve = prepareDescendDigitTasks(1, (v) => [...v]);
    const res = solve({
      start: [0.2],
      prepare: (at, needJacobian, isNewPoint): void => {
        events.push({ x: at[0]!, needJacobian, isNewPoint });
        if (isNewPoint) {
          ++fkCount;
          cachedX = at[0]!;
          cachedSin = Math.sin(cachedX);
          cachedCos = Math.cos(cachedX);
        }
      },
      read: (): IAutoMovieFitDigitDescent.IReading => ({
        primary: [cachedSin - 0.8],
        secondary: [],
        jacobian: () => [[cachedCos]],
      }),
      tolerance: () => 1e-10,
      maxIterations: 20,
    });
    assert.ok(Math.abs(Math.sin(res.values[0]!) - 0.8) <= 1e-9);
    // Opening evaluation requests Jacobian on a new point in a single prepare call.
    assert.equal(events[0]!.needJacobian, true);
    assert.equal(events[0]!.isNewPoint, true);
    // Every accepted trial promotes via (needJacobian=true, isNewPoint=false)
    // without incrementing FK count.
    const promoted = events.filter((e) => e.needJacobian && !e.isNewPoint);
    assert.ok(promoted.length >= 1);
    assert.equal(fkCount, res.metrics.residualEvaluations);
  });

  test("optimizes SO(3) and SE(3) rotations via manifold retraction without gimbal lock", () => {
    // Rotate a pair of orthonormal frame axes from identity to a 90-deg pitch
    // plus 60-deg roll target (where Euler angles hit gimbal lock) using an
    // SO(3) quaternion manifold (ambient 4, tangent 3).
    const normalizeQuat = (v: readonly number[]): number[] => {
      const len: number = Math.hypot(v[0]!, v[1]!, v[2]!, v[3]!);
      return [v[0]! / len, v[1]! / len, v[2]! / len, v[3]! / len];
    };
    const rotateVec = (
      q: readonly number[],
      vx: number,
      vy: number,
      vz: number,
    ): [number, number, number] => {
      const qx: number = q[0]!;
      const qy: number = q[1]!;
      const qz: number = q[2]!;
      const qw: number = q[3]!;
      const tx: number = 2 * (qy * vz - qz * vy);
      const ty: number = 2 * (qz * vx - qx * vz);
      const tz: number = 2 * (qx * vy - qy * vx);
      return [
        vx + qw * tx + (qy * tz - qz * ty),
        vy + qw * ty + (qz * tx - qx * tz),
        vz + qw * tz + (qx * ty - qy * tx),
      ];
    };
    const targetQ: readonly number[] = normalizeQuat([0.5, 0.5, 0.3, 0.64]);
    const targetX = rotateVec(targetQ, 1, 0, 0);
    const targetY = rotateVec(targetQ, 0, 1, 0);

    const solveSo3 = prepareDescendDigitTasks(3, normalizeQuat);
    const resSo3 = solveSo3({
      start: [0, 0, 0, 1],
      manifolds: [{ type: "so3", ambientOffset: 0 }],
      read: (q): IAutoMovieFitDigitDescent.IReading => {
        const rx = rotateVec(q, 1, 0, 0);
        const ry = rotateVec(q, 0, 1, 0);
        return {
          primary: [
            rx[0] - targetX[0],
            rx[1] - targetX[1],
            rx[2] - targetX[2],
            ry[0] - targetY[0],
            ry[1] - targetY[1],
            ry[2] - targetY[2],
          ],
          secondary: [],
        };
      },
      tolerance: () => 1e-8,
      stopAtTolerance: true,
      maxIterations: 30,
    });
    assert.ok(resSo3.metrics.primaryNorm <= 1e-8, `so3 norm=${resSo3.metrics.primaryNorm}`);
    const qNorm: number = Math.hypot(
      resSo3.values[0]!,
      resSo3.values[1]!,
      resSo3.values[2]!,
      resSo3.values[3]!,
    );
    assert.ok(Math.abs(qNorm - 1) <= 1e-12);

    // SE(3) coupled translation + rotation (ambient 7, tangent 6).
    const projectSe3 = (v: readonly number[]): number[] => {
      const len: number = Math.hypot(v[3]!, v[4]!, v[5]!, v[6]!);
      return [
        v[0]!,
        v[1]!,
        v[2]!,
        v[3]! / len,
        v[4]! / len,
        v[5]! / len,
        v[6]! / len,
      ];
    };
    const solveSe3 = prepareDescendDigitTasks(6, projectSe3);
    const resSe3 = solveSe3({
      start: [0, 0, 0, 0, 0, 0, 1],
      manifolds: [{ type: "se3", ambientOffset: 0 }],
      read: (v): IAutoMovieFitDigitDescent.IReading => {
        const q = [v[3]!, v[4]!, v[5]!, v[6]!];
        const rx = rotateVec(q, 1, 0, 0);
        const ry = rotateVec(q, 0, 1, 0);
        return {
          primary: [
            v[0]! - 1.5,
            v[1]! + 0.75,
            v[2]! - 2.25,
            rx[0] - targetX[0],
            rx[1] - targetX[1],
            rx[2] - targetX[2],
            ry[0] - targetY[0],
            ry[1] - targetY[1],
            ry[2] - targetY[2],
          ],
          secondary: [],
        };
      },
      tolerance: () => 1e-8,
      stopAtTolerance: true,
      maxIterations: 30,
    });
    assert.ok(resSe3.metrics.primaryNorm <= 1e-8, `se3 norm=${resSe3.metrics.primaryNorm}`);
    assert.ok(Math.abs(resSe3.values[0]! - 1.5) <= 1e-8);
    assert.ok(Math.abs(resSe3.values[1]! + 0.75) <= 1e-8);
    assert.ok(Math.abs(resSe3.values[2]! - 2.25) <= 1e-8);
  });

  test("solves coupled multi-inequality soft QP to exact merit optimum without singular collapse when J1 = 0", () => {
    // 1) Overdetermined primary + multiple inequalities (initially satisfied at [0, 0]):
    //    Minimize 0.5*((x0-4)^2 + (x1-3)^2) + 0.5*(max(0, x0+x1-3)^2 + max(0, x0-1)^2 + max(0, -x1)^2).
    //    Stationarity with c0, c1 active and c2 inactive:
    //      (x0-4) + (x0+x1-3) + (x0-1) = 3*x0 + x1 - 8 = 0
    //      (x1-3) + (x0+x1-3)          = x0 + 2*x1 - 6 = 0
    //    => exact unique global minimizer x0 = 2, x1 = 2 (c0 = 1, c1 = 1, c2 = -2).
    const solve = prepareDescendDigitTasks(2, identity);
    const res = solve({
      start: [0, 0],
      read: ([x0, x1]): IAutoMovieFitDigitDescent.IReading => ({
        primary: [x0! - 4, x1! - 3],
        inequalities: [x0! + x1! - 3, x0! - 1, -x1!],
        secondary: [],
        jacobian: () => [
          [1, 0],
          [0, 1],
          [1, 1],
          [1, 0],
          [0, -1],
        ],
      }),
      tolerance: () => 1e-6,
      maxIterations: 20,
    });
    assert.ok(Math.abs(res.values[0]! - 2) <= 1e-6, `x0=${res.values[0]}`);
    assert.ok(Math.abs(res.values[1]! - 2) <= 1e-6, `x1=${res.values[1]}`);
    assert.ok(res.metrics.iterations <= 5, `iterations=${res.metrics.iterations}`);

    // 2) Pure inequality feasibility problem with empty primary (J1 = 0,
    //    mirrors solveArmSwivelConstraint): trust-region damping uses full
    //    active inequality curvature and softSlack = 1 so nonlinear curvature
    //    never triggers undamped jumps or singular termination.
    const solvePureIneq = prepareDescendDigitTasks(1, identity);
    const pureRes = solvePureIneq({
      start: [0],
      read: ([theta]): IAutoMovieFitDigitDescent.IReading => ({
        primary: [],
        inequalities: [0.5 - Math.sin(theta!)],
        secondary: [],
        jacobian: () => [[-Math.cos(theta!)]],
      }),
      tolerance: () => 1e-6,
      maxIterations: 30,
    });
    assert.notEqual(pureRes.termination, "singular");
    assert.ok(
      pureRes.metrics.maxInequalityViolation <= 1e-6,
      `ineq=${pureRes.metrics.maxInequalityViolation}`,
    );
    assert.ok(Math.sin(pureRes.values[0]!) >= 0.5 - 1e-6);
  });

  test("ends inside every inequality when they share an interior", () => {
    // Balls that share the point `inside` with some room, entered from afar.
    // Repeated rows, rows that differ by a rounding and gentle slopes keep the
    // same set, so they must keep the same outcome.
    let state: number = 0.271828;
    const next = (): number => (state = (state * 16807.13 + 0.317) % 1);
    const point = (reach: number): number[] =>
      Array.from({ length: 4 }, () => reach * (2 * next() - 1));
    const solve = prepareDescendDigitTasks(4, identity);
    for (const { copies, spread, slope } of [
      { copies: 1, spread: 0, slope: 1 },
      { copies: 3, spread: 0, slope: 1 },
      { copies: 3, spread: 1e-9, slope: 1 },
      { copies: 1, spread: 0, slope: 1e-3 },
      { copies: 1, spread: 0, slope: 30 },
    ])
      for (let run: number = 0; run < 40; ++run) {
        const inside = point(1);
        const balls = Array.from({ length: 8 }, () => {
          const centre = point(3);
          const radius: number =
            Math.hypot(...centre.map((v, i) => v - inside[i]!)) + 0.05 + 0.2 * next();
          return Array.from({ length: copies }, () => ({
            centre: centre.map((v) => v + spread * (2 * next() - 1)),
            radius: radius + spread,
          }));
        }).flat();
        const res = solve({
          start: point(6),
          read: (x): IAutoMovieFitDigitDescent.IReading => ({
            primary: [],
            secondary: [],
            inequalities: balls.map(
              ({ centre, radius }) =>
                slope * (Math.hypot(...centre.map((v, i) => v - x[i]!)) - radius),
            ),
          }),
          tolerance: () => 0,
          stopAtTolerance: true,
        });
        assert.equal(res.termination, "tolerance");
        assert.ok(res.inequalities.every((value) => value <= 0));
        // One active row that barely turns a variable must not hold the radius.
        assert.ok(res.metrics.iterations <= 40, `iterations=${res.metrics.iterations}`);
      }
  });

  test("lowers a goal to its optimum on curved rows and never leaves them", () => {
    // Nearest point to (3, 3) in the unit disc with x1 <= 0.6: (0.8, 0.6), a
    // corner of two rows. The primary ties x2 to x0 * x1.
    const solve = prepareDescendDigitTasks(3, identity);
    const res = solve({
      start: [-3, 2, 1],
      read: ([x0, x1, x2]): IAutoMovieFitDigitDescent.IReading => ({
        primary: [x2! - x0! * x1!],
        secondary: [x0! - 3, x1! - 3],
        inequalities: [Math.hypot(x0!, x1!) - 1, x1! - 0.6],
      }),
      secondaryAfterPrimary: true,
      tolerance: () => 1e-6,
    });
    assert.ok(res.inequalities.every((value) => value <= 0));
    assert.ok(Math.abs(res.primary[0]!) <= 1e-6);
    assert.ok(Math.abs(res.values[0]! - 0.8) <= 1e-3, `x0=${res.values[0]}`);
    assert.ok(Math.abs(res.values[1]! - 0.6) <= 1e-3, `x1=${res.values[1]}`);
    assert.ok(res.metrics.iterations <= 30, `iterations=${res.metrics.iterations}`);
  });
});
