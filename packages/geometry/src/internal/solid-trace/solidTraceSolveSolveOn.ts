import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySolidTraceOperations } from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  AutoMovieSolidChartVector4,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTraceLaw,
  IAutoMovieSolidTraceTrialTrial,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";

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
): IAutoMovieSolidIntersection.IPoint | null {
  if (observation === undefined) {
    let x1: AutoMovieSolidChartVector4 = [
      guess[0],
      guess[1],
      guess[2],
      guess[3],
    ];
    const partStart1: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
      part,
      x1[0],
      x1[1],
    );
    if (!partStart1.success || partStart1.value === null) return null;
    const initialB1: ISolidTraceTrial1 | null = solidTraceTrial1(
      host,
      face,
      x1[2],
      x1[3],
      budget.left > 0,
    );
    if (initialB1 === null) return null;
    if (initialB1.crossed) budget.left--;
    let currentFace1: number = initialB1.face;
    x1 = [x1[0], x1[1], initialB1.u, initialB1.v];
    let a1: ISolidSurfaceJet1 = partStart1.value;
    let b1: ISolidSurfaceJet1 = initialB1.jet;
    function residual1(
      aj: ISolidSurfaceJet1,
      bj: ISolidSurfaceJet1,
      xs: AutoMovieSolidChartVector4,
    ): [number, number, number, number] {
      return [
        aj.p[0] - bj.p[0],
        aj.p[1] - bj.p[1],
        aj.p[2] - bj.p[2],
        law.g(aj.p, xs[1], t),
      ];
    }
    let r1: [number, number, number, number] = residual1(a1, b1, x1);
    let gap1: number = Math.hypot(r1[0], r1[1], r1[2], r1[3]);

    for (
      let step: number = 0;
      step < SOLID_TRACE_SOLVE_STEPS && gap1 > tolerance;
      step++
    ) {
      const J: number[][] = solidTraceSolveJacobian(a1, b1, law, t);
      const dx: number[] | null = AutoMovieGeometryMath.solveLinearSystem(J, [
        -r1[0],
        -r1[1],
        -r1[2],
        -r1[3],
      ]);
      if (dx === null) return null;
      let k: number = 1;
      let moved: boolean = false;
      for (let halving: number = 0; halving < 20; halving++, k /= 2) {
        const y: AutoMovieSolidChartVector4 = [
          x1[0] + k * dx[0]!,
          x1[1] + k * dx[1]!,
          x1[2] + k * dx[2]!,
          x1[3] + k * dx[3]!,
        ];
        const partTrial1: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
          part,
          y[0],
          y[1],
        );
        if (!partTrial1.success || partTrial1.value === null) continue;
        const ay1: ISolidSurfaceJet1 = partTrial1.value;
        const by1: ISolidTraceTrial1 | null = solidTraceTrial1(
          host,
          currentFace1,
          y[2],
          y[3],
          budget.left > 0,
        );
        if (by1 === null) continue;
        const mapped: AutoMovieSolidChartVector4 = [y[0], y[1], by1.u, by1.v];
        const ry1: [number, number, number, number] = residual1(
          ay1,
          by1.jet,
          mapped,
        );
        const candidateGap: number = Math.hypot(ry1[0], ry1[1], ry1[2], ry1[3]);
        if (candidateGap < gap1) {
          if (by1.crossed) budget.left--;
          currentFace1 = by1.face;
          x1 = mapped;
          a1 = ay1;
          b1 = by1.jet;
          r1 = ry1;
          gap1 = candidateGap;
          moved = true;
          break;
        }
      }
      if (!moved) return null;
    }
    if (gap1 > tolerance) return null;

    const polish1: number[] | null = AutoMovieGeometryMath.solveLinearSystem(
      solidTraceSolveJacobian(a1, b1, law, t),
      [-r1[0], -r1[1], -r1[2], -r1[3]],
    );
    if (polish1 !== null) {
      const y: AutoMovieSolidChartVector4 = [
        x1[0] + polish1[0]!,
        x1[1] + polish1[1]!,
        x1[2] + polish1[2]!,
        x1[3] + polish1[3]!,
      ];
      const ay1: ISolidSurfaceJet1 | null = solidDomainJet1(
        part,
        y[0],
        y[1],
      ).value;
      if (ay1 !== null) {
        const by1: ISolidTraceTrial1 | null = solidTraceTrial1(
          host,
          currentFace1,
          y[2],
          y[3],
          budget.left > 0,
        );
        if (by1 !== null) {
          const mapped: AutoMovieSolidChartVector4 = [y[0], y[1], by1.u, by1.v];
          const polishedR: [number, number, number, number] = residual1(
            ay1,
            by1.jet,
            mapped,
          );
          const polishedGap: number = Math.hypot(
            polishedR[0],
            polishedR[1],
            polishedR[2],
            polishedR[3],
          );
          if (polishedGap <= gap1) {
            if (by1.crossed) budget.left--;
            currentFace1 = by1.face;
            x1 = mapped;
          }
        }
      }
    }
    const finalPart: ReturnType<typeof solidDomainJet> = solidDomainJet(
      part,
      x1[0],
      x1[1],
    );
    if (!finalPart.success || finalPart.value === null) return null;
    const hostSurface: IAutoMovieSolidSurface | undefined =
      host.faces[currentFace1];
    if (hostSurface === undefined) return null;
    const finalHost: ReturnType<typeof solidDomainJet> = solidDomainJet(
      hostSurface,
      x1[2],
      x1[3],
    );
    if (!finalHost.success || finalHost.value === null) return null;
    return solidTraceSolvePoint(
      finalPart.value,
      finalHost.value,
      law,
      t,
      x1,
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
    return [...AutoMovieGeometrySolidVector.sub(aj.p, bj.p), law.g(aj.p, xs[1], t)];
  }
  function size(r: number[]): number {
    return Math.hypot(...r);
  }
  let r: number[] = residual(a, b, x);
  let gap: number = size(r);
  holdSolidTraceMeeting(observation, gap, r, a, b, budget.left);

  for (
    let step: number = 0;
    step < SOLID_TRACE_SOLVE_STEPS && gap > tolerance;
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
  if (gap > tolerance)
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
