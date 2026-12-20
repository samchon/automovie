import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  AutoMovieSolidChartVector4,
  AutoMovieVector3Tuple,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTraceLaw,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";

import { SOLID_TRACE_SOLVE_HALVINGS } from "./SOLID_TRACE_SOLVE_HALVINGS";
import { recordSolidTraceFailure } from "./recordSolidTraceFailure";
import { solidTraceSolveSolve } from "./solidTraceSolveSolve";

export function solidTraceSolveAdvance(
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidAtlas,
  law: IAutoMovieSolidTraceLaw.ILaw,
  from: IAutoMovieSolidIntersection.IPoint,
  target: number,
  tolerance: number,
  observation?: AutoMovieGeometrySolidTraceSolve.IObservation,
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
    const predicted: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [1, current.point],
      [step, current.tangent],
      [(step * step) / 2, current.second],
    ]);
    const t: number =
      Math.abs(target - current.t - step) === 0 ? target : current.t + step;
    if (t === current.t) return null;
    const next: IAutoMovieSolidIntersection.IPoint | null = solidTraceSolveSolve(
      part,
      host,
      law,
      t,
      guess,
      current.face,
      tolerance,
      observation,
    );
    const length: number = AutoMovieGeometrySolidVector.norm(
      AutoMovieGeometrySolidVector.sub(predicted, current.point),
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
        : AutoMovieGeometrySolidVector.norm(
            AutoMovieGeometrySolidVector.sub(next.point, predicted),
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
      recordSolidTraceFailure(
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
    if (++halvings > SOLID_TRACE_SOLVE_HALVINGS) return null;
    h = step / 2;
  }
  return current.t === target ? current : null;
}
