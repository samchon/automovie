import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieEnginePhysicalIcpController } from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

/** The least size a relative bound scales from, metres: a millimetre. */
const SCALE: number = 1e-3;

/**
 * The least the rate weight must pull the total toward the last one, metres:
 * ten times the converged resolution of the program.
 */
const PULL: number = 10 * PhysicalTolerance.CONVERGED;

/**
 * The rounding of a few double operations on an integral of order 1e-5: half an
 * ulp there is under 1e-21, so a short chain stays under 1e-15.
 */
const INTEGRAL_ROUNDING: number = 1e-15;

/** A floor point on the controller's plane, metres. */
interface IPlane {
  x: number;
  y: number;
}

/** The capture point's natural frequency for a 0.9 m pendulum, 1/s. */
const OMEGA: number = Math.sqrt(9.81 / 0.9);

/** The controller's step, seconds. */
const DT: number = 0.004;

/** A square support of a half width about the origin. */
function square(half: number): IPlane[] {
  return [
    { x: -half, y: -half },
    { x: half, y: -half },
    { x: half, y: half },
    { x: -half, y: half },
  ];
}

/** Assert a value matches a closed form to the accumulated rounding of its size. */
function close(title: string, actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <=
      PhysicalTolerance.ACCUMULATED * Math.max(SCALE, Math.abs(expected)), `${title}: ${actual} vs ${expected}`);
}

/**
 * The minimizer of 1/2 x^T H x - h^T x subject to a x <= b by exhaustive
 * active-set enumeration: every set of up to four rows taken as equalities, its
 * KKT system solved, the feasible point with non-negative multipliers and the
 * least cost kept.
 */
function bruteForce(
  h: number[][],
  g: number[],
  rows: { a: number[]; b: number }[],
  cost: (x: number[]) => number,
): number[] {
  const minima: { x: number[]; cost: number }[] = [];
  function choose(start: number, picked: number[]): void {
    const n: number = 4 + picked.length;
    const m: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n + 1 }, (_, j): number => {
        if (j === n) return i < 4 ? g[i]! : rows[picked[i - 4]!]!.b;
        if (i < 4 && j < 4) return h[i]![j]!;
        if (i < 4) return rows[picked[j - 4]!]!.a[i]!;
        if (j < 4) return rows[picked[i - 4]!]!.a[j]!;
        return 0;
      }),
    );
    const solution: number[] | null = gauss(m);
    if (solution) {
      const x: number[] = solution.slice(0, 4);
      const feasible: boolean = rows.every(
        (row) =>
          row.a.reduce((s, v, i) => s + v * x[i]!, 0) <=
          row.b + PhysicalTolerance.ROUNDING,
      );
      const dual: boolean = solution
        .slice(4)
        .every((v: number): boolean => v >= -PhysicalTolerance.ACCUMULATED);
      if (feasible && dual) minima.push({ x, cost: cost(x) });
    }
    if (picked.length === 4) return;
    for (let i: number = start; i < rows.length; i++)
      choose(i + 1, [...picked, i]);
  }
  choose(0, []);
  minima.sort((a, b) => a.cost - b.cost);
  if (minima.length === 0) throw new Error("no feasible active set");
  return minima[0]!.x;
}

/** Gaussian elimination with partial pivoting; null for a singular system. */
function gauss(m: number[][]): number[] | null {
  const n: number = m.length;
  const scale: number = Math.max(
    ...m.flatMap((row) => row.slice(0, n).map(Math.abs)),
  );
  for (let col: number = 0; col < n; col++) {
    let pivot: number = col;
    for (let row: number = col + 1; row < n; row++)
      if (Math.abs(m[row]![col]!) > Math.abs(m[pivot]![col]!)) pivot = row;
    if (Math.abs(m[pivot]![col]!) <= PhysicalTolerance.ROUNDING * scale)
      return null;
    [m[col], m[pivot]] = [m[pivot]!, m[col]!];
    for (let row: number = col + 1; row < n; row++) {
      const f: number = m[row]![col]! / m[col]![col]!;
      for (let k: number = col; k <= n; k++) m[row]![k]! -= f * m[col]![k]!;
    }
  }
  const x: number[] = new Array<number>(n).fill(0);
  for (let i: number = n - 1; i >= 0; i--) {
    let s: number = m[i]![n]!;
    for (let k: number = i + 1; k < n; k++) s -= m[i]![k]! * x[k]!;
    x[i] = s / m[i]![i]!;
  }
  return x;
}

describe("AutoMovieEnginePhysicalIcpController.prepareUpdate", (): void => {
  /**
   * `AutoMovieEnginePhysicalIcpController` follows IHMC's ICP feedback program
   * (`ICPControllerHelper`, `ICPControllerQPSolver`, `ICPController`,
   * `AngularMomentumIntegrator`), with Zulu's weights.
   *
   * Along one axis with the motion frame aligned, the program's tasks are `1/2 a
   * c^2 + 1/2 10 m^2 + 1/2 r (s - f)^2 + 2 * 1/2 w (s / k - e)^2` with `s = c +
   * m` the total feedback, `a` the CoP weight 0.5 over the gains' magnitude, `r`
   * the rate weight over `dt^2`, `f` the last total and `w` the dynamics weight,
   * counted twice; its stationary point is `s = (r f + 2 w e / k) / (10 a / (a +
   * 10) + r + 2 w / k^2)` with `a c = 10 m`.
   *
   * Scenarios:
   *
   * 1. Unconstrained, a plan moving along +x: a forward error takes `k = 1 + 2.5`, a
   *    lateral one `k = 1 + 2.0`, and at rest both take `k = 1 + 2.0`, each split
   *    by the closed form; a rate weight of 1e-4 and a last total of 0.03 m pulls
   *    the total toward it by the closed form.
   * 2. Over a 4 cm square: a 5 cm forward error holds the centre of pressure at the
   *    edge less the 2 mm safe distance and puts the rest in the pivot's offset,
   *    so the pivot leaves the support; a 4 mm error stays inside; a diagonal one
   *    ends on the shrunk corner; no support leaves it free.
   * 3. An exactly zero error at rest fails the program once, sticks the integral at
   *    zero and holds the pivot on the capture point; a 1 mm error then solves
   *    and gathers `K_i dt e`; a moving plan clears the integral.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains feedback split, rate regularization, support constraints and integral state for moving or quiet plans.
   * @evidence contracts/development/testing.md#behavioral-verification Runs the controller with aligned forward/lateral motion, previous feedback, limits on a small support and zero and nonzero rest errors.
   * @evidence contracts/development/testing.md#independent-expectations The one-axis stationary point and a c = 10 m fix the gain-weighted split. A 4 cm support shrunk by 2 mm bounds pressure while the pivot may move farther.
   */
  test("`AutoMovieEnginePhysicalIcpController` follows IHMC's ICP feedback program (`ICPControllerHelper`, `ICPControllerQPSolver`, `ICPController`, `AngularMomentumIntegrator`), with Zulu's weights", (): void => {
    const zulu = AutoMovieEnginePhysicalIcpController.ZULU;
    function run(props: {
      error: IPlane;
      desiredVelocity?: IPlane;
      support?: IPlane[];
      state?: AutoMovieEnginePhysicalIcpController.IState;
      parameters?: Partial<AutoMovieEnginePhysicalIcpController.IParameters>;
      center?: IPlane;
    }): AutoMovieEnginePhysicalIcpController.IResult {
      return AutoMovieEnginePhysicalIcpController.prepareUpdate({
        dt: DT,
        ...(props.parameters === undefined
          ? {}
          : { parameters: props.parameters }),
      })({
        state: props.state ?? AutoMovieEnginePhysicalIcpController.create(),
        support: props.support ?? square(1),
        desired: { x: 0, y: 0 },
        desiredVelocity: props.desiredVelocity ?? { x: 0, y: 0 },
        capture: props.error,
        center: props.center ?? { x: 0, y: 0 },
        omega: OMEGA,
      });
    }
    function split(
      e: number,
      k: number,
      magnitude: number,
      rate: number = zulu.rateWeight,
      last: number = 0,
    ): { s: number; c: number; m: number } {
      const a: number = zulu.forwardWeight / magnitude;
      const r: number = rate / (DT * DT);
      const w: number = zulu.dynamicsWeight;
      const s: number =
        (r * last + (2 * w * e) / k) /
        ((zulu.cmpWeight * a) / (a + zulu.cmpWeight) + r + (2 * w) / (k * k));
      return {
        s,
        c: (zulu.cmpWeight * s) / (a + zulu.cmpWeight),
        m: (a * s) / (a + zulu.cmpWeight),
      };
    }
    const moving: number = Math.hypot(1 + zulu.kpParallel, 1 + zulu.kpOrthogonal);
    const resting: number = Math.sqrt(2) * (1 + zulu.kpOrthogonal);

    // 1. Unconstrained feedback.
    const along: IPlane = { x: 0.2, y: 0 };
    const forward = run({ error: { x: 0.01, y: 0 }, desiredVelocity: along });
    const f = split(0.01, 1 + zulu.kpParallel, moving);
    close("forward dCoP", forward.state.copDelta.x, f.c);
    close("forward dCMP", forward.state.cmpDelta.x, f.m);
    close("forward CoP", forward.cop.x, -0.2 / OMEGA + f.c);
    const lateral = run({ error: { x: 0, y: 0.01 }, desiredVelocity: along });
    const l = split(0.01, 1 + zulu.kpOrthogonal, moving);
    close("lateral dCoP", lateral.state.copDelta.y, l.c);
    close("lateral dCMP", lateral.state.cmpDelta.y, l.m);
    const rest = run({ error: { x: 0.01, y: 0 } });
    const z = split(0.01, 1 + zulu.kpOrthogonal, resting);
    close("rest dCoP", rest.state.copDelta.x, z.c);
    close("rest dCMP", rest.state.cmpDelta.x, z.m);
    const pulled = run({
      error: { x: 0.01, y: 0 },
      desiredVelocity: along,
      state: {
        ...AutoMovieEnginePhysicalIcpController.create(),
        copDelta: { x: 0.02, y: 0 },
        cmpDelta: { x: 0.01, y: 0 },
      },
      parameters: { rateWeight: 1e-4 },
    });
    const p = split(0.01, 1 + zulu.kpParallel, moving, 1e-4, 0.03);
    close("rate dCoP", pulled.state.copDelta.x, p.c);
    close("rate dCMP", pulled.state.cmpDelta.x, p.m);
    assert.ok(p.s > 0.03 && p.s < f.s - PULL, "the rate pulls toward the last total");

    // 2. The support constrains the centre of pressure.
    const half: number = 0.02;
    const k: number = 1 + zulu.kpOrthogonal;
    const r: number = zulu.rateWeight / (DT * DT);
    const w: number = 2 * zulu.dynamicsWeight;
    const a: number = zulu.forwardWeight / (Math.sqrt(2) * k);
    const edge: number = half - zulu.safeCopDistance;
    const bound = run({ error: { x: 0.05, y: 0 }, support: square(half) });
    close("bound CoP", bound.cop.x, edge);
    close(
      "bound dCMP",
      bound.state.cmpDelta.x,
      (-(r + w / (k * k)) * edge + (w / k) * 0.05) /
        (zulu.cmpWeight + r + w / (k * k)),
    );
    assert.ok(bound.cmp.x > half, "the pivot leaves the support");
    const inside = run({ error: { x: 0.004, y: 0 }, support: square(half) });
    const s: number =
      ((w / k) * 0.004) /
      ((zulu.cmpWeight * a) / (a + zulu.cmpWeight) + r + w / (k * k));
    close(
      "inside CoP",
      inside.cop.x,
      (zulu.cmpWeight * s) / (a + zulu.cmpWeight),
    );
    const corner = run({ error: { x: 0.05, y: 0.05 }, support: square(half) });
    close("corner x", corner.cop.x, edge);
    close("corner y", corner.cop.y, edge);
    const free = run({ error: { x: 0.05, y: 0 }, support: [] });
    assert.ok(free.cop.x > half, "no support, no constraint");

    // 3. A zero error and the integral.
    const first = run({ error: { x: 0, y: 0 }, support: square(0.5) });
    assert.deepEqual([
        first.converged,
        first.state.failures,
        first.state.integrator.stuck,
        first.state.integrator.integral,
        first.cmp,
      ], [false, 1, true, { x: 0, y: 0 }, { x: 0, y: 0 }], "a zero error");
    const second = run({
      error: { x: 0.001, y: 0 },
      support: square(0.5),
      state: first.state,
    });
    assert.ok(second.converged &&
        Math.abs(second.state.integrator.integral.x - 2.0 * DT * 0.001) <
          INTEGRAL_ROUNDING, "the integral gathers");
    const third = run({
      error: { x: 0.001, y: 0 },
      support: square(0.5),
      state: second.state,
      desiredVelocity: { x: 0.1, y: 0 },
    });
    assert.deepEqual(third.state.integrator, {
      stuck: false,
      integral: { x: 0, y: 0 },
    }, "a moving plan clears it");
  });

  /**
   * The ICP controller's feedback pair is the exact minimizer of IHMC's program:
   * on small problems with several constraints active it matches a brute-force
   * dense solve to 1e-9 m.
   *
   * The reference program is rebuilt here from the reference's task definitions,
   * not from the port's assembly: the cost J(x) over x = (dCoP, dCMP) is the sum
   * of the CoP and CMP feedback costs, the CoP-CMP and total rate costs, the
   * dynamics cost |K^-1 (dCoP + dCMP) - e|^2 counted twice and the direction cost
   * of the feedback's cross product with K e (`ICPControllerQPInputCalculator`
   * l.35-165, `ICPControllerQPSolver` l.748-772), with K = R diag(1 + K_p) R^T
   * and the CoP weight R diag(0.5, 0.5) R^T over |1 + K_p| in the plan's motion
   * frame R (`ICPControllerHelper` l.30-57). Its H and h come from J by
   * polarization; the rows are the centre of pressure inside the rectangle shrunk
   * by 2 mm,
   *
   * |R^T (dCoP + dCMP)| within the magnitude bounds and dCoP + dCMP within dt
   *
   * Times the rate bound of the last total (`ICPControllerQPConstraintCalculator`
   * l.29-176). Every active set of up to four rows is solved by its KKT system;
   * the feasible one with non-negative multipliers is the minimizer.
   *
   * Scenarios:
   *
   * 1. A diagonal plan, an error the bounds cut, a last solution and both rate
   *    weights set: several rows bind.
   * 2. A plan at rest, the centre of pressure driven into a rectangle corner.
   * 3. Scenario 1 just after `initialize`, which drops the bounds (l.385).
   *
   * @evidence contracts/development/common.md#meaningful-documentation Defines the exact constrained feedback minimum for diagonal motion, a quiet corner and freshly initialized limits.
   * @evidence contracts/development/testing.md#behavioral-verification Solves prepared inputs with previous feedback, magnitude and rate constraints, then repeats after initializing the controller.
   * @evidence contracts/development/testing.md#independent-expectations The reference derives cost and inequality rows from published definitions, enumerates up to four active rows and checks the minimum within 1e-9 m.
   */
  test("the ICP controller's feedback pair is the exact minimizer of IHMC's program", (): void => {
    const omega: number = Math.sqrt(9.81 / 0.9);
    const dt: number = 0.004;
    const parameters: Partial<AutoMovieEnginePhysicalIcpController.IParameters> =
      {
        rateWeight: 1e-5,
        copCmpRateWeight: 1e-6,
        maxFeedbackParallel: 0.05,
        maxFeedbackOrthogonal: 0.03,
        maxFeedbackRate: 2.0,
      };
    const p: AutoMovieEnginePhysicalIcpController.IParameters = {
      ...AutoMovieEnginePhysicalIcpController.ZULU,
      ...parameters,
    };
    const last: AutoMovieEnginePhysicalIcpController.IState = {
      ...AutoMovieEnginePhysicalIcpController.create(),
      copDelta: { x: 0.012, y: -0.004 },
      cmpDelta: { x: 0.003, y: 0.002 },
    };
    const cases: {
      title: string;
      state: AutoMovieEnginePhysicalIcpController.IState;
      velocity: { x: number; y: number };
      error: { x: number; y: number };
      box: { x0: number; x1: number; y0: number; y1: number };
      bounded: boolean;
    }[] = [
      {
        title: "diagonal",
        state: last,
        velocity: { x: 0.15, y: 0.1 },
        error: { x: 0.03, y: -0.02 },
        box: { x0: -0.1, x1: -0.02, y0: -0.07, y1: 0.0 },
        bounded: true,
      },
      {
        title: "corner",
        state: AutoMovieEnginePhysicalIcpController.create(),
        velocity: { x: 0, y: 0 },
        error: { x: 0.04, y: 0.03 },
        box: { x0: -0.03, x1: 0.02, y0: -0.02, y1: 0.015 },
        bounded: true,
      },
      {
        title: "initialized",
        state: AutoMovieEnginePhysicalIcpController.initialize(last),
        velocity: { x: 0.15, y: 0.1 },
        error: { x: 0.03, y: -0.02 },
        box: { x0: -0.1, x1: -0.02, y0: -0.07, y1: 0.0 },
        bounded: false,
      },
    ];
    for (const c of cases) {
      const desired = { x: 0, y: 0 };
      const result: AutoMovieEnginePhysicalIcpController.IResult =
        AutoMovieEnginePhysicalIcpController.prepareUpdate({ dt, parameters })({
          state: c.state,
          support: [
            { x: c.box.x0, y: c.box.y0 },
            { x: c.box.x1, y: c.box.y0 },
            { x: c.box.x1, y: c.box.y1 },
            { x: c.box.x0, y: c.box.y1 },
          ],
          desired,
          desiredVelocity: c.velocity,
          capture: c.error,
          center: { x: 0, y: 0 },
          omega,
        });

      // The motion frame and the reference's matrices in it.
      const speed: number = Math.hypot(c.velocity.x, c.velocity.y);
      const ux: number = speed > 0 ? c.velocity.x / speed : 1;
      const uy: number = speed > 0 ? c.velocity.y / speed : 0;
      const along: number = speed > 0 ? 1 + p.kpParallel : 1 + p.kpOrthogonal;
      const across: number = 1 + p.kpOrthogonal;
      function frame(u: number, v: number): number[][] {
        return [
          [u * ux * ux + v * uy * uy, (u - v) * ux * uy],
          [(u - v) * ux * uy, u * uy * uy + v * ux * ux],
        ];
      }
      const kGain: number[][] = frame(along, across);
      const magnitude: number =
        speed > 0 ? Math.hypot(along, across) : Math.sqrt(2) * across;
      const copWeight: number[][] = frame(
        speed > 0 ? p.forwardWeight : p.lateralWeight,
        p.lateralWeight,
      ).map((row) => row.map((v) => v / magnitude));
      const det: number =
        kGain[0]![0]! * kGain[1]![1]! - kGain[0]![1]! * kGain[1]![0]!;
      const kInverse: number[][] = [
        [kGain[1]![1]! / det, -kGain[0]![1]! / det],
        [-kGain[1]![0]! / det, kGain[0]![0]! / det],
      ];
      const ke = [
        kGain[0]![0]! * c.error.x + kGain[0]![1]! * c.error.y,
        kGain[1]![0]! * c.error.x + kGain[1]![1]! * c.error.y,
      ];
      const dir = [
        ke[0]! / Math.hypot(ke[0]!, ke[1]!),
        ke[1]! / Math.hypot(ke[0]!, ke[1]!),
      ];
      const pc = [c.state.copDelta.x, c.state.copDelta.y];
      const pm = [c.state.cmpDelta.x, c.state.cmpDelta.y];
      const pt = [pc[0]! + pm[0]!, pc[1]! + pm[1]!];
      const q: number = p.copCmpRateWeight / (dt * dt);
      const r: number = p.rateWeight / (dt * dt);
      function quad(m: number[][], v: number[]): number {
        return (
          v[0]! * (m[0]![0]! * v[0]! + m[0]![1]! * v[1]!) +
          v[1]! * (m[1]![0]! * v[0]! + m[1]![1]! * v[1]!)
        );
      }
      function cost(x: number[]): number {
        const dc = [x[0]!, x[1]!];
        const dm = [x[2]!, x[3]!];
        const s = [dc[0]! + dm[0]!, dc[1]! + dm[1]!];
        const residual = [
          kInverse[0]![0]! * s[0]! + kInverse[0]![1]! * s[1]! - c.error.x,
          kInverse[1]![0]! * s[0]! + kInverse[1]![1]! * s[1]! - c.error.y,
        ];
        const cross: number = dir[1]! * s[0]! - dir[0]! * s[1]!;
        function sq(v: number[]): number {
          return v[0]! * v[0]! + v[1]! * v[1]!;
        }
        return (
          0.5 * quad(copWeight, dc) +
          0.5 * p.cmpWeight * sq(dm) +
          0.5 * q * sq([dc[0]! - pc[0]!, dc[1]! - pc[1]!]) +
          0.5 * q * sq([dm[0]! - pm[0]!, dm[1]! - pm[1]!]) +
          0.5 * r * sq([s[0]! - pt[0]!, s[1]! - pt[1]!]) +
          2 * 0.5 * p.dynamicsWeight * sq(residual) +
          0.5 * p.directionWeight * cross * cross
        );
      }

      // H and h of J = 1/2 x^T H x - h^T x + c by polarization.
      function unit(i: number, scale: number = 1): number[] {
        return [0, 1, 2, 3].map((j: number): number => (j === i ? scale : 0));
      }
      function add(a: number[], b: number[]): number[] {
        return a.map((v, i) => v + b[i]!);
      }
      const zero: number = cost([0, 0, 0, 0]);
      const h: number[][] = [0, 1, 2, 3].map((i) =>
        [0, 1, 2, 3].map(
          (j) =>
            cost(add(unit(i), unit(j))) - cost(unit(i)) - cost(unit(j)) + zero,
        ),
      );
      const g: number[] = [0, 1, 2, 3].map(
        (i) => -(cost(unit(i)) - cost(unit(i, -1))) / 2,
      );

      // The rows a x <= b.
      const ff = {
        x: desired.x - c.velocity.x / omega,
        y: desired.y - c.velocity.y / omega,
      };
      const d: number = p.safeCopDistance;
      const rows: { a: number[]; b: number }[] = [
        { a: [1, 0, 0, 0], b: c.box.x1 - d - ff.x },
        { a: [-1, 0, 0, 0], b: -(c.box.x0 + d - ff.x) },
        { a: [0, 1, 0, 0], b: c.box.y1 - d - ff.y },
        { a: [0, -1, 0, 0], b: -(c.box.y0 + d - ff.y) },
      ];
      if (c.bounded) {
        const t =
          speed > 0
            ? [
                [ux, uy],
                [-uy, ux],
              ]
            : [
                [1, 0],
                [0, 1],
              ];
        const maxima = [
          speed > 0 ? p.maxFeedbackParallel : p.maxFeedbackOrthogonal,
          p.maxFeedbackOrthogonal,
        ];
        for (const sign of [1, -1])
          for (const k of [0, 1]) {
            rows.push({
              a: [t[k]![0]!, t[k]![1]!, t[k]![0]!, t[k]![1]!].map(
                (v) => sign * v,
              ),
              b: maxima[k]!,
            });
            rows.push({
              a: [
                k === 0 ? sign : 0,
                k === 1 ? sign : 0,
                k === 0 ? sign : 0,
                k === 1 ? sign : 0,
              ],
              b: sign * pt[k]! + dt * p.maxFeedbackRate,
            });
          }
      }
      const best: number[] = bruteForce(h, g, rows, cost);
      const actual: number[] = [
        result.state.copDelta.x,
        result.state.copDelta.y,
        result.state.cmpDelta.x,
        result.state.cmpDelta.y,
      ];
      assert.ok(actual.every(
          (v: number, i: number): boolean =>
            Math.abs(v - best[i]!) <= PhysicalTolerance.ACCUMULATED,
        ), `${c.title}: ${JSON.stringify(actual)} vs ${JSON.stringify(best)}`);
      const binding: number = rows.filter(
        (row) =>
          Math.abs(row.a.reduce((s, v, i) => s + v * best[i]!, 0) - row.b) <
          PhysicalTolerance.ACCUMULATED,
      ).length;
      assert.ok(binding >= 1, `${c.title} binds rows`);
    }
  });
});
