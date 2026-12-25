import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";
import type { AutoMovieSolidChartVector4 } from "../../geometry/solid/AutoMovieSolidChartVector4";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieSolidTraceLaw } from "../../geometry/solid/IAutoMovieSolidTraceLaw";
import { SOLID_TRACE_SOLVE_HALVINGS } from "./SOLID_TRACE_SOLVE_HALVINGS";
import { recordSolidTraceFailure } from "./recordSolidTraceFailure";
import { solidTraceSolveSolve } from "./solidTraceSolveSolve";
import { hypotBinary64 } from "../binary64/binary64Operations";

export function solidTraceSolveAdvance(
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidAtlas,
  law: IAutoMovieSolidTraceLaw.ILaw,
  from: IAutoMovieSolidIntersection.IPoint,
  target: number,
  tolerance: number,
  observation?: AutoMovieGeometrySolidTraceSolve.IObservation,
): IAutoMovieSolidIntersection.IPoint | null {
  if (!Number.isFinite(target) || !Number.isFinite(tolerance) || tolerance < 0)
    return null;
  let current: IAutoMovieSolidIntersection.IPoint = from;

  /*
   * Signed original interval, also the maximum recovered proposal.
   */
  const span: number = target - from.t;
  let h: number = span;
  let halvings: number = 0;
  const guess: AutoMovieSolidChartVector4 = [0, 0, 0, 0];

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
    const halfStep2: number = (step * step) / 2;
    const rate: Readonly<AutoMovieSolidChartVector4> = current.rate;
    const rate2: Readonly<AutoMovieSolidChartVector4> = current.rate2;
    guess[0] = current.s + rate[0] * step + (rate2[0] * step * step) / 2;
    guess[1] = current.phi + rate[1] * step + (rate2[1] * step * step) / 2;
    guess[2] = current.y + rate[2] * step + (rate2[2] * step * step) / 2;
    guess[3] = current.theta + rate[3] * step + (rate2[3] * step * step) / 2;

    const cp0: number = current.point[0];
    const cp1: number = current.point[1];
    const cp2: number = current.point[2];
    const pred0: number =
      0 + 1 * cp0 + step * current.tangent[0] + halfStep2 * current.second[0];
    const pred1: number =
      0 + 1 * cp1 + step * current.tangent[1] + halfStep2 * current.second[1];
    const pred2: number =
      0 + 1 * cp2 + step * current.tangent[2] + halfStep2 * current.second[2];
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
    const length: number = hypotBinary64(pred0 - cp0, pred1 - cp1, pred2 - cp2);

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
        : hypotBinary64(
            next.point[0] - pred0,
            next.point[1] - pred1,
            next.point[2] - pred2,
          );
    if (next !== null && Number.isFinite(defect) && defect <= allowance) {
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
        predicted: [pred0, pred1, pred2],
        tangent: current.tangent,
        guess: [guess[0], guess[1], guess[2], guess[3]],
        halving: halvings,
        distance: next === null ? null : defect,
        allowance,
      };
    if (++halvings > SOLID_TRACE_SOLVE_HALVINGS) return null;
    h = step / 2;
  }
  return current.t === target ? current : null;
}
