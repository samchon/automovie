import { AutoMovieEngineKinematics, AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieFitDigitDescent,
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";
import type { prepareHumanFitVariablesBounds } from "./variables/prepareHumanFitVariablesBounds";

/**
 * Recover simultaneous contacts when the linearized absolute-error fit
 * leaves a limb behind. A damped least-squares step gives the largest
 * misses the most leverage. Probe through the actual skeleton projection
 * so a coupled joint limit also changes the derivative of its other axes.
 *
 * Ceres 70d6efc7, LevenbergMarquardtStrategy. The engine supplies the
 * projected descent, damping and feasible differences. Keep the fit's
 * centimetre and degree coordinates and its original admission test.
 */
export function prepareSupportDescent(
  units: readonly number[],
  bounds: ReturnType<typeof prepareHumanFitVariablesBounds>,
): (merit: IHumanBodyFitMeritMerit, seed: Float64Array) => IHumanBodyFitMeritEvaluation | undefined {
  return (merit: IHumanBodyFitMeritMerit, seed: Float64Array): IHumanBodyFitMeritEvaluation | undefined => {
    const start: number[] = Array.from(seed, (v: number, i: number): number => v / units[i]!);
    const limits: IAutoMovieMotionHumanQuadraticProgram.IRow[] = bounds(seed, Infinity);
    const low: number[] = start.map((v: number, i: number): number => v + limits[i]!.l);
    const high: number[] = start.map((v: number, i: number): number => v + limits[i]!.u);
    const fixed: boolean = low.some((v: number, i: number): boolean => v === high[i]);
    let columns: (number[] | undefined)[] | undefined;
    function pose(x: readonly number[]): Float64Array {
      return Float64Array.from(x, (v: number, i: number): number => v * units[i]!);
    }
    const descend: ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitDescent> =
      AutoMovieEngineKinematics.prepareFitDigitDescent(units.length, {
        step: AutoMovieEngineRomTolerance,
        tolerance: (): number => HUMAN_BODY_FIT_BAND,
        project: (x: readonly number[]): number[] => x.map((v: number, i: number): number =>
          Math.max(low[i]!, Math.min(v, high[i]!)),
        ),
        read: (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
          const primary: number[] = merit.supportResidual(pose(x));
          if (!fixed) return { primary, secondary: [] };
          // Both feasible probes of a locked axis are the same pose.
          if (columns === undefined) {
            const zero: number[] = new Array<number>(primary.length).fill(0);
            columns = low.map((v: number, i: number): number[] | undefined =>
              v === high[i] ? zero : undefined,
            );
          }
          return {
            primary,
            secondary: [],
            jacobianColumns: (): (number[] | undefined)[] => columns!,
          };
        },
      });
    const result: IHumanBodyFitMeritEvaluation = merit.evaluate(pose(descend(start)));
    return merit.holds(result.misses) ? result : undefined;
  };
}
