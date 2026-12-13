import { AutoMovieEngineKinematics, AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieFitDigitDescent,
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";
import type { prepareHumanBodyFitRows } from "./prepareHumanBodyFitRows";
import type { prepareSupportJacobian } from "./prepareSupportJacobian";
import type { prepareHumanFitVariablesBounds } from "./variables/prepareHumanFitVariablesBounds";

/**
 * Fit simultaneous supports before solving a general constrained problem.
 *
 * Ceres 70d6efc7, LevenbergMarquardtStrategy and EvaluationCallback.
 * Differentiate only accepted readings. A rejected damping trial cannot
 * replace the admitted pose. The engine uses centimetres and degrees and
 * the original feasibility predicate still owns all contact and clearance
 * limits. A full rotation uses the projected numerical derivative because
 * its signed error has the opposite convention to the convex model.
 */
export function prepareSupportDescent(
  units: readonly number[],
  bounds: ReturnType<typeof prepareHumanFitVariablesBounds>,
  jacobian: ReturnType<typeof prepareSupportJacobian>,
): (
  merit: IHumanBodyFitMeritMerit,
  seed: Float64Array,
  rows: ReturnType<typeof prepareHumanBodyFitRows> | undefined,
) => IHumanBodyFitMeritEvaluation | undefined {
  return (
    merit: IHumanBodyFitMeritMerit,
    seed: Float64Array,
    rows: ReturnType<typeof prepareHumanBodyFitRows> | undefined,
  ): IHumanBodyFitMeritEvaluation | undefined => {
    const start: number[] = Array.from(seed, (v: number, i: number): number => v / units[i]!);
    const limits: IAutoMovieMotionHumanQuadraticProgram.IRow[] = bounds(seed, Infinity);
    const low: number[] = start.map((v: number, i: number): number => v + limits[i]!.l);
    const high: number[] = start.map((v: number, i: number): number => v + limits[i]!.u);
    let accepted: IHumanBodyFitMeritEvaluation | undefined;
    function pose(x: readonly number[]): Float64Array {
      return Float64Array.from(x, (v: number, i: number): number => v * units[i]!);
    }
    const descend: ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitDescent> =
      AutoMovieEngineKinematics.prepareFitDigitDescent(units.length, {
        step: AutoMovieEngineRomTolerance,
        tolerance: (): number => HUMAN_BODY_FIT_BAND,
        stopAtTolerance: true,
        project: (x: readonly number[]): number[] => x.map((v: number, i: number): number =>
          Math.max(low[i]!, Math.min(v, high[i]!)),
        ),
        read: (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
          const point: Float64Array = pose(x);
          if (rows === undefined)
            return { primary: merit.supportResidual(point), secondary: [] };
          const evaluation: IHumanBodyFitMeritEvaluation = merit.evaluate(point);
          const primary: number[] = evaluation.misses.goals.flat();
          for (const gap of evaluation.gaps) primary.push(Math.min(0, gap.distance));
          const offset: number = primary.length;
          for (const height of evaluation.r.heights) primary.push(Math.min(0, height));
          for (const i of evaluation.touching) primary[offset + i] = evaluation.r.heights[i]!;
          return {
            primary,
            secondary: [],
            jacobian: (): number[][] => {
              accepted = evaluation;
              return jacobian(evaluation, rows);
            },
          };
        },
      });
    const solved: number[] = descend(start);
    const result: IHumanBodyFitMeritEvaluation = accepted ?? merit.evaluate(pose(solved));
    return merit.holds(result.misses) ? result : undefined;
  };
}
