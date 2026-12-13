import { AutoMovieEngineKinematics, AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieFitDigitDescent,
  IAutoMovieMotionHumanBodyFitTypes,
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
 * limits. Use the convex model’s signed rotation residual so its SO(3)
 * derivative also serves this projection. A rejected rotation can still
 * take the original projected numerical recovery after the general fit.
 */
export function prepareSupportDescent(
  units: readonly number[],
  bounds: ReturnType<typeof prepareHumanFitVariablesBounds>,
  jacobian: ReturnType<typeof prepareSupportJacobian>,
): (
  merit: IHumanBodyFitMeritMerit,
  seed: Float64Array,
  rows: ReturnType<typeof prepareHumanBodyFitRows> | undefined,
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  opening?: IHumanBodyFitMeritEvaluation,
  limits?: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[],
) => IHumanBodyFitMeritEvaluation | undefined {
  return (
    merit: IHumanBodyFitMeritMerit,
    seed: Float64Array,
    rows: ReturnType<typeof prepareHumanBodyFitRows> | undefined,
    targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
    opening?: IHumanBodyFitMeritEvaluation,
    limits: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[] = bounds(seed, Infinity),
  ): IHumanBodyFitMeritEvaluation | undefined => {
    const start: number[] = Array.from(seed, (v: number, i: number): number => v / units[i]!);
    const low: number[] = start.map((v: number, i: number): number => v + limits[i]!.l);
    const high: number[] = start.map((v: number, i: number): number => v + limits[i]!.u);
    let accepted: IHumanBodyFitMeritEvaluation | undefined;
    const rotations: number[] = [];
    if (opening !== undefined) {
      let offset: number = 0;
      for (const [i, target] of targets.entries()) {
        if (target.rotation !== undefined) rotations.push(offset + (target.axes?.length ?? 3));
        offset += opening.misses.goals[i]!.length;
      }
    }
    function coordinate(i: number, value: number): number {
      return Math.max(low[i]!, Math.min(value, high[i]!));
    }
    function pose(x: readonly number[]): Float64Array {
      return Float64Array.from(x, (v: number, i: number): number => v * units[i]!);
    }
    const descend: ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitDescent> =
      AutoMovieEngineKinematics.prepareFitDigitDescent(units.length, {
        step: AutoMovieEngineRomTolerance,
        tolerance: (): number => HUMAN_BODY_FIT_BAND,
        stopAtTolerance: true,
        project: (x: readonly number[]): number[] =>
          x.map((v: number, i: number): number => coordinate(i, v)),
        projectCoordinate: coordinate,
        read: (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
          if (rows === undefined)
            return { primary: merit.supportResidual(pose(x)), secondary: [] };
          const evaluation: IHumanBodyFitMeritEvaluation =
            accepted === undefined && opening !== undefined &&
            x.every((v: number, i: number): boolean => v === start[i])
              ? opening : merit.evaluate(pose(x));
          const primary: number[] = evaluation.misses.goals.flat();
          // humanFitTargetSlopesRotation differentiates -Log(goal current^-1).
          for (const first of rotations)
            for (let i: number = first; i < first + 3; ++i) primary[i] = -primary[i]!;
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
