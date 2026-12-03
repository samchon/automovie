import type {
  AutoMovieSolidChartVector4,
  AutoMovieVector3Tuple,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTraceLaw,
  IAutoMovieSolidTraceTrialTrial,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineConstruction } from "./AutoMovieEngineConstruction";
import { AutoMovieEngineSolidDomain } from "./AutoMovieEngineSolidDomain";
import { AutoMovieEngineSolidVector } from "./AutoMovieEngineSolidVector";
import { AutoMovieSolidTraceObservation } from "./construction/AutoMovieSolidTraceObservation";

/**
 * The meeting points of an intersection trace
 * (`AutoMovieEngineSolidIntersection`): Newton's method on the four equations
 * `A(s, phi) = B(y, theta)` and the parameter law, on one host face or across
 * an atlas's faces where the host point leaves one, each point's first and
 * second rates in `t` by the implicit function theorem, and the continuation
 * step from one point to the next with its halving.
 */
export namespace AutoMovieEngineSolidTraceSolve {
  /** Closed identities of actual existing numerical/domain rejection guards. */
  export type Reason =
    | "invalid-host-chart"
    | "host-jet-unavailable"
    | "host-crossing-budget"
    | "host-face-limit"
    | "host-open-boundary"
    | "host-receiver-unavailable"
    | "part-jet-unavailable"
    | "host-trial-unavailable"
    | "singular-newton-jacobian"
    | "residual-not-decreasing"
    | "line-search-stalled"
    | "newton-iterations"
    | "singular-first-rate"
    | "singular-second-rate"
    | "branch-distance"
    | "walk-step-failed"
    | "walk-step-limit"
    | "singular-tangent";

  /** The last accepted meeting of the two surfaces. */
  export interface ILastMeeting {
    /** Its native chart coordinates (s, phi, y, theta). */
    chart: readonly number[];

    /** Its world point, mm. */
    point: AutoMovieVector3Tuple;

    /** The host face it lies on. */
    face: number;
  }

  /** The last attempted walk step. */
  export interface IStepAttempt {
    /** The step's length along the trace parameter. */
    h: number;

    /** The second-order predicted world point, mm. */
    predicted: AutoMovieVector3Tuple;

    /** The world tangent the prediction followed. */
    tangent: AutoMovieVector3Tuple;

    /** The predicted native chart coordinates the corrector started from. */
    guess: readonly number[];

    /** How many times the step was halved after a rejection. */
    halving: number;

    /**
     * Actual world correction distance and guard allowance; null before a
     * corrected point exists.
     */
    distance: number | null;

    /** The guard allowance, mm; null before a corrected point exists. */
    allowance: number | null;
  }

  /** One detached terminal failure and its last actual rejected trial, if any. */
  export interface IFailure extends IRejected, IData {
    /**
     * Latest actually rejected trial in this attempt, not a claim that it
     * caused every later failure.
     */
    lastRejectedTrial: IRejected | null;
  }

  /**
   * Actual rejected native chart; trials have two host coordinates, solves
   * four.
   */
  export interface IRejected {
    /**
     * Actual existing guard that rejected this attempt; never a guessed
     * geometric cause.
     */
    reason: Reason;
    /**
     * Native rejected coordinates: host [u,v] or solve [s,phi,y,theta], in
     * their original mm/radian units.
     */
    chart: readonly number[];
    /** Actual host-atlas face index used by the rejected attempt. */
    face: number;
  }

  /**
   * Data already available at a guard; null explicitly means not observed
   * there.
   */
  export interface IData {
    /**
     * Already evaluated unscaled combined meeting/law residual norm, or null if
     * not evaluated.
     */
    gap: number | null;
    /**
     * Three world meeting residuals followed by the original unscaled law
     * residual, or null.
     */
    residual: readonly number[] | null;
    /**
     * Actual four-by-four matrix used by a solve; null when this guard did not
     * obtain one.
     */
    jacobian: readonly (readonly number[])[] | null;
    /**
     * Actual already-read part physical2 in its native chart, or explicitly
     * unavailable null.
     */
    part: IAutoMovieSolidSurface.IJet | null;
    /**
     * Actual already-read host physical2 in its native chart, or explicitly
     * unavailable null.
     */
    host: IAutoMovieSolidSurface.IJet | null;
    /**
     * Remaining actual shared host-crossing budget at this guard, or null if
     * not read here.
     */
    budget: number | null;
  }

  /**
   * One failed direction, separate accepted and attempted states in native
   * coordinates.
   */
  export interface IDirection {
    /**
     * Direction relative to the original seed tangent: forward plus one or
     * reverse minus one.
     */
    sense: 1 | -1;
    /**
     * Actual existing guard that rejected this attempt; never a guessed
     * geometric cause.
     */
    reason: Reason;
    /**
     * World chords already accumulated before this terminal first-walk state,
     * mm.
     */
    length: number;
    /**
     * Last accepted native meeting and its world point, distinct from the
     * attempted prediction.
     */
    last: ILastMeeting;
    /**
     * Last attempted chord in mm and its actual prediction, or null when no
     * step was attempted.
     */
    step: IStepAttempt | null;
    /**
     * Actual terminal solver snapshot, or null when rejection occurred outside
     * that solver.
     */
    solve: IFailure | null;
  }

  /**
   * One call-owned meeting attempt; successful data is borrowed until its
   * caller returns.
   */
  export interface IObservation {
    /**
     * Latest detached terminal failure for this one meeting attempt; initially
     * null.
     */
    failure: IFailure | null;
    /** Latest actually rejected trial, cleared when the next host trial begins. */
    trial: IRejected | null;
    /**
     * Borrowed data from the current successful meeting until the caller
     * returns or snapshots a failure.
     */
    meeting: IData | null;
    /** Current actual step values, absent until the walk evaluates a prediction. */
    step: IDirection["step"];
  }
  /** Newton steps per solve. */
  export const STEPS: number = 40;

  /** Halvings of one continuation step before the trace is lost. */
  export const HALVINGS: number = 24;

  /** Face changes one solve may make before it is lost. */
  export const SWITCHES: number = 4;

  /**
   * One meeting point at a parameter on an atlas: Newton on one face, and where
   * the host point leaves that face's kept region, again on the neighbour from
   * the mapped point.
   *
   * @param part The part's surface.
   * @param host The host's faces.
   * @param law The parameter's law.
   * @param t The parameter.
   * @param guess `[s, phi, y, theta]` to start from.
   * @param face The host face to start on.
   * @param tolerance Largest gap accepted, mm.
   * @returns The point with its face, or null when a solve fails or the point
   *   leaves through an open end.
   */
  export function solve(
    part: IAutoMovieSolidSurface,
    host: IAutoMovieSolidAtlas,
    law: IAutoMovieSolidTraceLaw.ILaw,
    t: number,
    guess: Readonly<AutoMovieSolidChartVector4>,
    face: number,
    tolerance: number,
    observation?: IObservation,
  ): IAutoMovieSolidIntersection.IPoint | null {
    let f: number = face;
    let x: AutoMovieSolidChartVector4 = [
      guess[0],
      guess[1],
      guess[2],
      guess[3],
    ];
    const budget: ISolveBudget = { left: SWITCHES };
    for (let k: number = 0; k <= SWITCHES; k++) {
      const p: IAutoMovieSolidIntersection.IPoint | null = solveOn(
        part,
        host,
        law,
        t,
        x,
        tolerance,
        f,
        budget,
        observation,
      );
      if (p === null) return null;
      f = p.face;
      if (host.kept(f, p.y, p.theta)) return p;
      if (budget.left === 0)
        return AutoMovieSolidTraceObservation.fail(
          observation,
          "host-crossing-budget",
          [p.s, p.phi, p.y, p.theta],
          f,
          { budget: budget.left },
        );
      const next: ISolveNext | null = host.across(f, p.y, p.theta);
      if (next === null)
        return AutoMovieSolidTraceObservation.fail(
          observation,
          "host-open-boundary",
          [p.s, p.phi, p.y, p.theta],
          f,
          { budget: budget.left },
        );
      budget.left--;
      f = next.face;
      x = [p.s, p.phi, next.u, next.v];
    }
    return AutoMovieSolidTraceObservation.fail(
      observation,
      "host-face-limit",
      x,
      f,
      {
        budget: budget.left,
      },
    );
  }

  /**
   * Continue from a point to a target parameter by predicted and corrected
   * steps, halving a rejected proposal and recovering a low-defect step.
   *
   * @param part The part's surface.
   * @param host The host's faces.
   * @param law The parameter's law.
   * @param from The point to continue from.
   * @param target The parameter to reach.
   * @param tolerance Largest gap accepted, mm.
   * @param observation Optional call-owned record of the last meeting attempt's
   *   refusal; it changes no candidate, budget or result.
   * @returns The point at the target, or null after more than {@link HALVINGS}
   *   consecutive failed halvings, 1024 meeting candidates, or a proposed
   *   parameter that cannot make finite representable progress.
   *
   *   The next proposal may double when the corrected world defect uses at most
   *   one eighth of the existing acceptance allowance. That is a bounded
   *   proposal heuristic, not a third-order error guarantee for a C2 surface;
   *   every candidate still passes the same predictor/corrector acceptance
   *   test. The original interval caps growth and each accepted point restarts
   *   the consecutive-failure counter. The 1024-candidate protection is a
   *   product work budget, not a geometric sufficiency condition or a wall-time
   *   bound. Different accepted substeps can change rounding or expose a budget
   *   failure without changing the source surfaces, Newton residual or
   *   tolerance.
   */
  export function advance(
    part: IAutoMovieSolidSurface,
    host: IAutoMovieSolidAtlas,
    law: IAutoMovieSolidTraceLaw.ILaw,
    from: IAutoMovieSolidIntersection.IPoint,
    target: number,
    tolerance: number,
    observation?: IObservation,
  ): IAutoMovieSolidIntersection.IPoint | null {
    let current: IAutoMovieSolidIntersection.IPoint = from;

    /*
     * Signed original interval, also the maximum recovered proposal.
     */
    const span: number = target - from.t;
    let h: number = span;
    let halvings: number = 0;

    /*
     * Every accepted or rejected meeting candidate spends the same product work
     * budget.
     */
    for (
      let attempt: number = 0;
      current.t !== target && attempt < 1024;
      attempt++
    ) {
      const step: number =
        Math.abs(target - current.t) < Math.abs(h) ? target - current.t : h;
      const x0: AutoMovieSolidChartVector4 = [
        current.s,
        current.phi,
        current.y,
        current.theta,
      ];
      const guess: AutoMovieSolidChartVector4 = x0.map(
        (v: number, i: number): number =>
          v + current.rate[i]! * step + (current.rate2[i]! * step * step) / 2,
      ) as AutoMovieSolidChartVector4;
      const predicted: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine(
        [
          [1, current.point],
          [step, current.tangent],
          [(step * step) / 2, current.second],
        ],
      );
      const t: number =
        Math.abs(target - current.t - step) === 0 ? target : current.t + step;
      if (t === current.t) return null;
      const next: IAutoMovieSolidIntersection.IPoint | null = solve(
        part,
        host,
        law,
        t,
        guess,
        current.face,
        tolerance,
        observation,
      );
      const length: number = AutoMovieEngineSolidVector.norm(
        AutoMovieEngineSolidVector.sub(predicted, current.point),
      );

      /*
       * The unchanged world-space predictor allowance, in mm.
       */
      const allowance: number = 0.25 * length + 10 * tolerance;

      /*
       * A missing correction is rejected; a present one keeps the original
       * defect norm.
       */
      const defect: number =
        next === null
          ? Infinity
          : AutoMovieEngineSolidVector.norm(
              AutoMovieEngineSolidVector.sub(next.point, predicted),
            );
      if (next !== null && defect <= allowance) {
        current = next;
        halvings = 0;

        // Recovery proposes a larger step; its own corrected result must still pass.
        h =
          defect <= allowance / 8
            ? Math.sign(step) * Math.min(Math.abs(span), 2 * Math.abs(step))
            : step;
        continue;
      }
      // A corrected point refused by the predictor allowance is this attempt's refusal; a failed solve has recorded its own.
      if (next !== null)
        AutoMovieSolidTraceObservation.fail(
          observation,
          "branch-distance",
          [next.s, next.phi, next.y, next.theta],
          next.face,
        );
      if (observation !== undefined)
        observation.step = {
          h: step,
          predicted,
          tangent: current.tangent,
          guess,
          halving: halvings,
          distance: next === null ? null : defect,
          allowance,
        };
      if (++halvings > HALVINGS) return null;
      h = step / 2;
    }
    return current.t === target ? current : null;
  }

  /**
   * A point moved by whole turns: its host phase, part phase and parameter
   * shifted.
   *
   * @param p The point.
   * @param theta The host phase's shift, radians.
   * @param phi The part phase's shift, radians.
   * @param t The parameter's shift, radians.
   * @returns The moved point, or the point itself for no shift.
   */
  export function shifted(
    p: IAutoMovieSolidIntersection.IPoint,
    theta: number,
    phi: number,
    t: number,
  ): IAutoMovieSolidIntersection.IPoint {
    return theta === 0 && phi === 0 && t === 0
      ? p
      : { ...p, theta: p.theta + theta, phi: p.phi + phi, t: p.t + t };
  }

  /*
   * One meeting point at a parameter, by Newton from a guess, with its jets.
   * Parameter part: The attached part.
   * Parameter host: The host.
   * Parameter law: The parameter's equation.
   * Parameter t: The parameter.
   * Parameter guess: `[s, phi, y, theta]` to start from.
   * Parameter tolerance: Largest gap accepted, mm.
   * Returns: The point, or null when Newton does not reach the tolerance within
   * STEPS or `J` is singular at the solution.
   */
  function solveOn(
    part: IAutoMovieSolidSurface,
    host: IAutoMovieSolidAtlas,
    law: IAutoMovieSolidTraceLaw.ILaw,
    t: number,
    guess: Readonly<AutoMovieSolidChartVector4>,
    tolerance: number,
    face: number,
    budget: ISolveOnBudget,
    observation?: IObservation,
  ): IAutoMovieSolidIntersection.IPoint | null {
    if (observation !== undefined) {
      observation.meeting = null;
      observation.trial = null;
      observation.failure = null;
    }
    let x: AutoMovieSolidChartVector4 = [
      guess[0],
      guess[1],
      guess[2],
      guess[3],
    ];
    const initialA: IAutoMovieSolidSurface.IJet | null = AutoMovieEngineSolidDomain.jet(
      part,
      x[0],
      x[1],
    );
    if (initialA === null)
      return AutoMovieSolidTraceObservation.fail(observation, "part-jet-unavailable", x, face, {
        budget: budget.left,
      });
    const initialB: IAutoMovieSolidTraceTrialTrial | null = AutoMovieEngineConstruction.solidTraceTrial(
      host,
      face,
      x[2],
      x[3],
      budget.left > 0,
      observation,
    );
    if (initialB === null)
      return AutoMovieSolidTraceObservation.fail(observation, "host-trial-unavailable", x, face, {
        part: initialA,
        budget: budget.left,
      });
    if (initialB.crossed) budget.left--;
    let currentFace: number = initialB.face;
    x = [x[0], x[1], initialB.u, initialB.v];
    let a: IAutoMovieSolidSurface.IJet = initialA;
    let b: IAutoMovieSolidSurface.IJet = initialB.jet;
    function residual(
      aj: IAutoMovieSolidSurface.IJet,
      bj: IAutoMovieSolidSurface.IJet,
      xs: AutoMovieSolidChartVector4,
    ): number[] {
      return [
        ...AutoMovieEngineSolidVector.sub(aj.p, bj.p),
        law.g(aj.p, xs[1], t),
      ];
    }
    function size(r: number[]): number {
      return Math.hypot(...r);
    }
    let r: number[] = residual(a, b, x);
    let gap: number = size(r);
    AutoMovieSolidTraceObservation.hold(observation, gap, r, a, b, budget.left);

    for (let step: number = 0; step < STEPS && gap > tolerance; step++) {
      const J: number[][] = jacobian(a, b, law, t);
      if (observation?.meeting !== undefined && observation.meeting !== null)
        observation.meeting.jacobian = J;
      const dx: number[] | null = AutoMovieEngineMath.solveLinearSystem(
        J,
        r.map((v: number): number => -v),
      );
      if (dx === null)
        return AutoMovieSolidTraceObservation.fail(
          observation,
          "singular-newton-jacobian",
          x,
          currentFace,
        );

      // A backtracking line search keeps every step a descent of the residual.
      let k: number = 1;
      let moved: boolean = false;
      for (let halving: number = 0; halving < 20; halving++, k /= 2) {
        const y: AutoMovieSolidChartVector4 = [
          x[0] + k * dx[0]!,
          x[1] + k * dx[1]!,
          x[2] + k * dx[2]!,
          x[3] + k * dx[3]!,
        ];
        const ay: IAutoMovieSolidSurface.IJet | null = AutoMovieEngineSolidDomain.jet(
          part,
          y[0],
          y[1],
        );
        if (ay === null) {
          AutoMovieSolidTraceObservation.reject(
            observation,
            "part-jet-unavailable",
            y,
            currentFace,
          );
          continue;
        }
        const by: IAutoMovieSolidTraceTrialTrial | null = AutoMovieEngineConstruction.solidTraceTrial(
          host,
          currentFace,
          y[2],
          y[3],
          budget.left > 0,
          observation,
        );
        if (by === null) continue;
        const mapped: AutoMovieSolidChartVector4 = [y[0], y[1], by.u, by.v];
        const ry: number[] = residual(ay, by.jet, mapped);
        const candidateGap: number = size(ry);
        if (candidateGap < gap) {
          if (by.crossed) budget.left--;
          currentFace = by.face;
          x = mapped;
          a = ay;
          b = by.jet;
          r = ry;
          gap = size(ry);
          AutoMovieSolidTraceObservation.hold(
            observation,
            gap,
            r,
            a,
            b,
            budget.left,
          );
          moved = true;
          break;
        }
        AutoMovieSolidTraceObservation.reject(
          observation,
          "residual-not-decreasing",
          mapped,
          by.face,
        );
      }
      if (!moved)
        return AutoMovieSolidTraceObservation.fail(
          observation,
          "line-search-stalled",
          x,
          currentFace,
        );
    }
    if (gap > tolerance)
      return AutoMovieSolidTraceObservation.fail(observation, "newton-iterations", x, currentFace);

    // One more Newton step past the tolerance, kept only if it does not
    // widen the residual: near the root it takes the residual to rounding, so
    // the curve read at neighbouring parameters carries no solver noise for
    // the blend's derivatives to amplify.
    const polish: number[] | null = AutoMovieEngineMath.solveLinearSystem(
      jacobian(a, b, law, t),
      r.map((v: number): number => -v),
    );
    if (polish !== null) {
      const y: AutoMovieSolidChartVector4 = [
        x[0] + polish[0]!,
        x[1] + polish[1]!,
        x[2] + polish[2]!,
        x[3] + polish[3]!,
      ];
      const ay: IAutoMovieSolidSurface.IJet | null = AutoMovieEngineSolidDomain.jet(
        part,
        y[0],
        y[1],
      );
      if (ay !== null) {
        const by: IAutoMovieSolidTraceTrialTrial | null = AutoMovieEngineConstruction.solidTraceTrial(
          host,
          currentFace,
          y[2],
          y[3],
          budget.left > 0,
          observation,
        );
        if (by !== null) {
          const mapped: AutoMovieSolidChartVector4 = [y[0], y[1], by.u, by.v];
          const polishedResidual: number[] = residual(ay, by.jet, mapped);
          const polishedGap: number = size(polishedResidual);
          if (polishedGap <= gap) {
            if (by.crossed) budget.left--;
            currentFace = by.face;
            x = mapped;
            a = ay;
            b = by.jet;
            AutoMovieSolidTraceObservation.hold(
              observation,
              polishedGap,
              polishedResidual,
              a,
              b,
              budget.left,
            );
          }
        }
      }
    }
    return point(a, b, law, t, x, currentFace, observation);
  }

  /*
   * The 4 by 4 Jacobian by rows: the meeting's three, then the parameter's.
   */
  function jacobian(
    a: IAutoMovieSolidSurface.IJet,
    b: IAutoMovieSolidSurface.IJet,
    law: IAutoMovieSolidTraceLaw.ILaw,
    t: number,
  ): number[][] {
    const [gp, gphi]: [AutoMovieVector3Tuple, number] = law.grad(t);
    return [
      ...[0, 1, 2].map((i: number): number[] => [
        a.u[i]!,
        a.v[i]!,
        -b.u[i]!,
        -b.v[i]!,
      ]),
      [AutoMovieEngineSolidVector.dot(gp, a.u), AutoMovieEngineSolidVector.dot(gp, a.v) + gphi, 0, 0],
    ];
  }

  /*
   * The point's jets from the two surfaces' jets at a solution.
   * Returns: The point, or null when `J` is singular.
   */
  function point(
    a: IAutoMovieSolidSurface.IJet,
    b: IAutoMovieSolidSurface.IJet,
    law: IAutoMovieSolidTraceLaw.ILaw,
    t: number,
    x: Readonly<AutoMovieSolidChartVector4>,
    face: number,
    observation?: IObservation,
  ): IAutoMovieSolidIntersection.IPoint | null {
    const J: number[][] = jacobian(a, b, law, t);
    if (observation?.meeting !== undefined && observation.meeting !== null)
      observation.meeting.jacobian = J;
    const rate: number[] | null = AutoMovieEngineMath.solveLinearSystem(J, [
      0,
      0,
      0,
      -law.gt(a.p, t),
    ]);
    if (rate === null)
      return AutoMovieSolidTraceObservation.fail(observation, "singular-first-rate", x, face);
    const [ds, dp, dy, dt] = rate as AutoMovieSolidChartVector4;
    const qa: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
      [ds * ds, a.uu],
      [2 * ds * dp, a.uv],
      [dp * dp, a.vv],
    ]);
    const qb: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
      [dy * dy, b.uu],
      [2 * dy * dt, b.uv],
      [dt * dt, b.vv],
    ]);
    const tangent: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
      [ds, a.u],
      [dp, a.v],
    ]);
    const qg: number = AutoMovieEngineSolidVector.dot(law.grad(t)[0], qa) + law.extra(a.p, tangent, t);
    const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(qa, qb);
    const rate2: number[] | null = AutoMovieEngineMath.solveLinearSystem(J, [
      -q[0],
      -q[1],
      -q[2],
      -qg,
    ]);
    if (rate2 === null)
      return AutoMovieSolidTraceObservation.fail(observation, "singular-second-rate", x, face);

    // The angle between the tangent planes from the normals' cross product.
    const na: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
      a.u,
      a.v,
    );
    const nb: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
      b.u,
      b.v,
    );
    const sine: number = AutoMovieEngineSolidVector.norm(AutoMovieEngineSolidVector.cross(na, nb)) / (AutoMovieEngineSolidVector.norm(na) * AutoMovieEngineSolidVector.norm(nb));

    return {
      t,
      face,
      s: x[0],
      phi: x[1],
      y: x[2],
      theta: x[3],
      point: a.p,
      tangent,
      second: AutoMovieEngineSolidVector.combine([
        [1, qa],
        [rate2[0]!, a.u],
        [rate2[1]!, a.v],
      ]),
      rate: rate as AutoMovieSolidChartVector4,
      rate2: rate2 as AutoMovieSolidChartVector4,
      angle: Math.asin(Math.min(1, sine)),
    };
  }

  interface ISolveBudget {
    left: number;
  }

  interface ISolveNext {
    face: number;
    u: number;
    v: number;
  }

  interface ISolveOnBudget {
    left: number;
  }
}
