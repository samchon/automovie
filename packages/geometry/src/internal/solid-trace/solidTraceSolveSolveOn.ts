import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { AutoMovieSolidChartVector4 } from "../../geometry/solid/AutoMovieSolidChartVector4";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieSolidTraceLaw } from "../../geometry/solid/IAutoMovieSolidTraceLaw";
import type { IAutoMovieSolidTraceTrialTrial } from "../../geometry/solid/IAutoMovieSolidTraceTrialTrial";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { preparePivotGate } from "../dense-linear-algebra/preparePivotGate";
import type { ISolidTraceTrial1 } from "../solid-construction/ISolidTraceTrial1";
import { solidTraceTrial } from "../solid-construction/solidTraceTrial";
import { solidTraceTrial1 } from "../solid-construction/solidTraceTrial1";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import type { ISolidTraceSolveSolveOnBudget } from "./ISolidTraceSolveSolveOnBudget";
import { SOLID_TRACE_SOLVE_STEPS } from "./SOLID_TRACE_SOLVE_STEPS";
import { holdSolidTraceMeeting } from "./holdSolidTraceMeeting";
import { recordSolidTraceFailure } from "./recordSolidTraceFailure";
import { rejectSolidTraceTrial } from "./rejectSolidTraceTrial";
import { solidDomainJet1 } from "./solidDomainJet1";
import { solidTraceSolveJacobian } from "./solidTraceSolveJacobian";
import { solidTraceSolvePoint } from "./solidTraceSolvePoint";
import { hypotBinary64 } from "../binary64/binary64Operations";

const solidDomainJet = AutoMovieGeometrySolidTraceOperations.solidDomainJet;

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
export function solidTraceSolveSolveOn(
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidAtlas,
  law: IAutoMovieSolidTraceLaw.ILaw,
  t: number,
  guess: Readonly<AutoMovieSolidChartVector4>,
  tolerance: number,
  face: number,
  budget: ISolidTraceSolveSolveOnBudget,
  observation?: AutoMovieGeometrySolidTraceSolve.IObservation,
  positionOnly: boolean = false,
): IAutoMovieSolidIntersection.IPoint | null {
  if (observation === undefined) {
    let x0: number = guess[0];
    let x1: number = guess[1];
    let x2: number = guess[2];
    let x3: number = guess[3];
    const partStart1: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
      part,
      x0,
      x1,
    );
    if (!partStart1.success || partStart1.value === null) return null;
    const initialB1: ISolidTraceTrial1 | null = solidTraceTrial1(
      host,
      face,
      x2,
      x3,
      budget.left > 0,
    );
    if (initialB1 === null) return null;
    if (initialB1.crossed) budget.left--;
    let currentFace1: number = initialB1.face;
    x2 = initialB1.u;
    x3 = initialB1.v;
    let a1: ISolidSurfaceJet1 = partStart1.value;
    let b1: ISolidSurfaceJet1 = initialB1.jet;
    let r0: number = a1.p[0] - b1.p[0];
    let r1: number = a1.p[1] - b1.p[1];
    let r2: number = a1.p[2] - b1.p[2];
    let r3: number = law.g(a1.p, x1, t);
    let gap1: number = hypotBinary64(r0, r1, r2, r3);
    const mat: Float64Array = new Float64Array(20);
    const dx: Float64Array = new Float64Array(4);

    if (!Number.isFinite(tolerance) || tolerance < 0 || !Number.isFinite(t))
      return null;
    for (
      let step: number = 0;
      step < SOLID_TRACE_SOLVE_STEPS && !(gap1 <= tolerance);
      step++
    ) {
      if (!solveTrace4(a1, b1, law, t, r0, r1, r2, r3, mat, dx)) return null;
      const dx0: number = dx[0]!;
      const dx1: number = dx[1]!;
      const dx2: number = dx[2]!;
      const dx3: number = dx[3]!;
      let k: number = 1;
      let moved: boolean = false;
      for (let halving: number = 0; halving < 20; halving++, k /= 2) {
        const y0: number = x0 + k * dx0;
        const y1: number = x1 + k * dx1;
        const y2: number = x2 + k * dx2;
        const y3: number = x3 + k * dx3;
        const partTrial1: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
          part,
          y0,
          y1,
        );
        if (!partTrial1.success || partTrial1.value === null) continue;
        const ay1: ISolidSurfaceJet1 = partTrial1.value;
        const by1: ISolidTraceTrial1 | null = solidTraceTrial1(
          host,
          currentFace1,
          y2,
          y3,
          budget.left > 0,
        );
        if (by1 === null) continue;
        const ry0: number = ay1.p[0] - by1.jet.p[0];
        const ry1: number = ay1.p[1] - by1.jet.p[1];
        const ry2: number = ay1.p[2] - by1.jet.p[2];
        const ry3: number = law.g(ay1.p, y1, t);
        const candidateGap: number = hypotBinary64(ry0, ry1, ry2, ry3);
        if (candidateGap < gap1) {
          if (by1.crossed) budget.left--;
          currentFace1 = by1.face;
          x0 = y0;
          x1 = y1;
          x2 = by1.u;
          x3 = by1.v;
          a1 = ay1;
          b1 = by1.jet;
          r0 = ry0;
          r1 = ry1;
          r2 = ry2;
          r3 = ry3;
          gap1 = candidateGap;
          moved = true;
          break;
        }
      }
      if (!moved) return null;
    }
    if (!Number.isFinite(gap1) || gap1 > tolerance) return null;

    if (solveTrace4(a1, b1, law, t, r0, r1, r2, r3, mat, dx)) {
      const y0: number = x0 + dx[0]!;
      const y1: number = x1 + dx[1]!;
      const y2: number = x2 + dx[2]!;
      const y3: number = x3 + dx[3]!;
      const ay1: ISolidSurfaceJet1 | null = solidDomainJet1(part, y0, y1).value;
      if (ay1 !== null) {
        const by1: ISolidTraceTrial1 | null = solidTraceTrial1(
          host,
          currentFace1,
          y2,
          y3,
          budget.left > 0,
        );
        if (by1 !== null) {
          const pr0: number = ay1.p[0] - by1.jet.p[0];
          const pr1: number = ay1.p[1] - by1.jet.p[1];
          const pr2: number = ay1.p[2] - by1.jet.p[2];
          const pr3: number = law.g(ay1.p, y1, t);
          const polishedGap: number = hypotBinary64(pr0, pr1, pr2, pr3);
          if (polishedGap <= gap1) {
            if (by1.crossed) budget.left--;
            currentFace1 = by1.face;
            x0 = y0;
            x1 = y1;
            x2 = by1.u;
            x3 = by1.v;
            a1 = ay1;
            b1 = by1.jet;
          }
        }
      }
    }
    if (positionOnly) {
      if (!solveTrace4(a1, b1, law, t, 0, 0, 0, 0, mat, dx)) return null;
      return {
        t,
        face: currentFace1,
        s: x0,
        phi: x1,
        y: x2,
        theta: x3,
        point: a1.p,
        tangent: [0, 0, 0],
        second: [0, 0, 0],
        rate: [0, 0, 0, 0],
        rate2: [0, 0, 0, 0],
        angle: 0,
      };
    }
    const finalPart: ReturnType<typeof solidDomainJet> = solidDomainJet(
      part,
      x0,
      x1,
    );
    if (!finalPart.success || finalPart.value === null) return null;
    const hostSurface: IAutoMovieSolidSurface | undefined =
      host.faces[currentFace1];
    if (hostSurface === undefined) return null;
    const finalHost: ReturnType<typeof solidDomainJet> = solidDomainJet(
      hostSurface,
      x2,
      x3,
    );
    if (!finalHost.success || finalHost.value === null) return null;
    return solidTraceSolvePoint(
      finalPart.value,
      finalHost.value,
      law,
      t,
      [x0, x1, x2, x3],
      currentFace1,
    );
  }
  if (observation !== undefined) {
    observation.meeting = null;
    observation.trial = null;
    observation.failure = null;
  }
  let x: AutoMovieSolidChartVector4 = [guess[0], guess[1], guess[2], guess[3]];
  const partStart = solidDomainJet(part, x[0], x[1]);
  if (!partStart.success || partStart.value === null)
    return recordSolidTraceFailure(observation, "part-jet-unavailable", x, face, {
      budget: budget.left,
      ...(partStart.success ? {} : { errors: partStart.errors }),
    });
  const initialA: IAutoMovieSolidSurface.IJet = partStart.value;
  const initialB: IAutoMovieSolidTraceTrialTrial | null = solidTraceTrial(
    host,
    face,
    x[2],
    x[3],
    budget.left > 0,
    observation,
  );
  if (initialB === null)
    return recordSolidTraceFailure(observation, "host-trial-unavailable", x, face, {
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
      ...AutoMovieGeometrySolidVector.sub(aj.p, bj.p),
      law.g(aj.p, xs[1], t),
    ];
  }
  function size(r: number[]): number {
    return hypotBinary64(r[0]!, r[1]!, r[2]!, r[3]!);
  }
  let r: number[] = residual(a, b, x);
  let gap: number = size(r);
  holdSolidTraceMeeting(observation, gap, r, a, b, budget.left);

  if (!Number.isFinite(tolerance) || tolerance < 0 || !Number.isFinite(t))
    return recordSolidTraceFailure(observation, "newton-iterations", x, currentFace);
  for (
    let step: number = 0;
    step < SOLID_TRACE_SOLVE_STEPS && !(gap <= tolerance);
    step++
  ) {
    const J: number[][] = solidTraceSolveJacobian(a, b, law, t);
    const currentMeeting: AutoMovieGeometrySolidTraceSolve.IObservation["meeting"] =
      observation.meeting;
    if (currentMeeting !== null) currentMeeting.jacobian = J;
    const dx: number[] | null = AutoMovieGeometryMath.solveLinearSystem(
      J,
      r.map((v: number): number => -v),
    );
    if (dx === null)
      return recordSolidTraceFailure(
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
      const partTrial = solidDomainJet(part, y[0], y[1]);
      if (!partTrial.success || partTrial.value === null) {
        rejectSolidTraceTrial(
          observation,
          "part-jet-unavailable",
          y,
          currentFace,
          partTrial.success ? undefined : partTrial.errors,
        );
        continue;
      }
      const ay: IAutoMovieSolidSurface.IJet = partTrial.value;
      const by: IAutoMovieSolidTraceTrialTrial | null = solidTraceTrial(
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
        holdSolidTraceMeeting(observation, gap, r, a, b, budget.left);
        moved = true;
        break;
      }
      rejectSolidTraceTrial(
        observation,
        "residual-not-decreasing",
        mapped,
        by.face,
      );
    }
    if (!moved)
      return recordSolidTraceFailure(
        observation,
        "line-search-stalled",
        x,
        currentFace,
      );
  }
  if (!Number.isFinite(gap) || gap > tolerance)
    return recordSolidTraceFailure(observation, "newton-iterations", x, currentFace);

  // One more Newton step past the tolerance, kept only if it does not
  // widen the residual: near the root it takes the residual to rounding, so
  // the curve read at neighbouring parameters carries no solver noise for
  // the blend's derivatives to amplify.
  const polish: number[] | null = AutoMovieGeometryMath.solveLinearSystem(
    solidTraceSolveJacobian(a, b, law, t),
    r.map((v: number): number => -v),
  );
  if (polish !== null) {
    const y: AutoMovieSolidChartVector4 = [
      x[0] + polish[0]!,
      x[1] + polish[1]!,
      x[2] + polish[2]!,
      x[3] + polish[3]!,
    ];
    const ay: IAutoMovieSolidSurface.IJet | null = solidDomainJet(
      part,
      y[0],
      y[1],
    ).value;
    if (ay !== null) {
      const by: IAutoMovieSolidTraceTrialTrial | null = solidTraceTrial(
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
          holdSolidTraceMeeting(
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
  return solidTraceSolvePoint(a, b, law, t, x, currentFace, observation);
}

/**
 * Solve the 4x4 intersection Newton system in place using partial-pivot
 * Gaussian elimination matching `solveDenseSystem(solidTraceSolveJacobian(...), -r)`
 * bit for bit without per-step row or matrix allocations.
 */
function solveTrace4(
  a: ISolidSurfaceJet1,
  b: ISolidSurfaceJet1,
  law: IAutoMovieSolidTraceLaw.ILaw,
  t: number,
  r0: number,
  r1: number,
  r2: number,
  r3: number,
  mat: Float64Array,
  out: Float64Array,
): boolean {
  const [gp, gphi] = law.grad(t);
  const au0: number = a.u[0];
  const au1: number = a.u[1];
  const au2: number = a.u[2];
  const av0: number = a.v[0];
  const av1: number = a.v[1];
  const av2: number = a.v[2];

  mat[0] = au0;
  mat[1] = av0;
  mat[2] = -b.u[0];
  mat[3] = -b.v[0];
  mat[4] = -r0;

  mat[5] = au1;
  mat[6] = av1;
  mat[7] = -b.u[1];
  mat[8] = -b.v[1];
  mat[9] = -r1;

  mat[10] = au2;
  mat[11] = av2;
  mat[12] = -b.u[2];
  mat[13] = -b.v[2];
  mat[14] = -r2;

  mat[15] = gp[0] * au0 + gp[1] * au1 + gp[2] * au2;
  mat[16] = gp[0] * av0 + gp[1] * av1 + gp[2] * av2 + gphi;
  mat[17] = 0;
  mat[18] = 0;
  mat[19] = -r3;

  const stands: (pivot: number, taken: number) => boolean = preparePivotGate(4);
  for (let col: number = 0; col < 4; ++col) {
    let pivot: number = col;
    let pivotMag: number = Math.abs(mat[col * 5 + col]!);
    for (let row: number = col + 1; row < 4; ++row) {
      const mag: number = Math.abs(mat[row * 5 + col]!);
      if (mag > pivotMag) {
        pivot = row;
        pivotMag = mag;
      }
    }
    let taken: number = 0;
    for (let prior: number = 0; prior < col; ++prior)
      taken += Math.abs(mat[pivot * 5 + prior]! * mat[prior * 5 + col]!);
    if (!stands(pivotMag, taken)) return false;
    const colBase: number = col * 5;
    if (pivot !== col) {
      const pivBase: number = pivot * 5;
      for (let e: number = 0; e < 5; ++e) {
        const tmp: number = mat[colBase + e]!;
        mat[colBase + e] = mat[pivBase + e]!;
        mat[pivBase + e] = tmp;
      }
    }
    const diag: number = mat[colBase + col]!;
    for (let row: number = col + 1; row < 4; ++row) {
      const rowBase: number = row * 5;
      const factor: number = mat[rowBase + col]! / diag;
      mat[rowBase + col] = factor;
      for (let e: number = col + 1; e < 5; ++e)
        mat[rowBase + e] = mat[rowBase + e]! - factor * mat[colBase + e]!;
    }
  }

  for (let row: number = 3; row >= 0; --row) {
    const base: number = row * 5;
    let sum: number = mat[base + 4]!;
    for (let e: number = row + 1; e < 4; ++e) sum -= mat[base + e]! * out[e]!;
    out[row] = sum / mat[base + row]!;
  }
  return true;
}
