import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreRomTolerance,
} from "@automovie/core";
import type {
  IAutoMovieFitDigitDescent,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";
import type { prepareHumanBodyFitRows } from "./prepareHumanBodyFitRows";
import type { prepareSupportJacobian } from "./prepareSupportJacobian";
import type { prepareHumanFitVariablesBounds } from "./variables/prepareHumanFitVariablesBounds";

/**
 * Fit simultaneous supports before solving a general constrained problem.
 *
 * Ceres 70d6efc7, LevenbergMarquardtStrategy, DenseNormalCholeskySolver and
 * EvaluationCallback; dm_control 9a220fc0, qpos_from_site_pose. Differentiate
 * only accepted readings, exit immediately when the caller's film-scale merit
 * admission passes before forming the final Jacobian, and cap outer iterations
 * and flat relative progress so infeasible starts hand off promptly.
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
  const stopBand: number = AutoMovieCoreFilmTolerance.REFINEMENT / 2;
  return (
    merit: IHumanBodyFitMeritMerit,
    seed: Float64Array,
    rows: ReturnType<typeof prepareHumanBodyFitRows> | undefined,
    targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
    opening?: IHumanBodyFitMeritEvaluation,
    limits: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[] = bounds(
      seed,
      Infinity,
    ),
  ): IHumanBodyFitMeritEvaluation | undefined => {
    const startFull: number[] = Array.from(
      seed,
      (v: number, i: number): number => v / units[i]!,
    );
    const activeIndices: number[] = [];
    for (let i: number = 0; i < units.length; ++i)
      if (limits[i]!.l < limits[i]!.u) activeIndices.push(i);
    if (activeIndices.length === 0) {
      const check: IHumanBodyFitMeritEvaluation = opening ??
        merit.evaluate(seed);
      return merit.holds(check.misses) ? check : undefined;
    }
    const active: readonly number[] | undefined =
      activeIndices.length < units.length ? activeIndices : undefined;
    const start: number[] =
      active === undefined
        ? startFull
        : active.map((idx: number): number => startFull[idx]!);
    const low: number[] =
      active === undefined
        ? startFull.map((v: number, i: number): number => v + limits[i]!.l)
        : active.map((idx: number): number => startFull[idx]! + limits[idx]!.l);
    const high: number[] =
      active === undefined
        ? startFull.map((v: number, i: number): number => v + limits[i]!.u)
        : active.map((idx: number): number => startFull[idx]! + limits[idx]!.u);
    let openingUsed: boolean = false;
    let admittedEvaluation: IHumanBodyFitMeritEvaluation | undefined;
    const evaluations: WeakMap<IAutoMovieFitDigitDescent.IReading, IHumanBodyFitMeritEvaluation> = new WeakMap();
    const rotations: number[] = [];
    if (rows !== undefined) {
      let offset: number = 0;
      for (const [i, target] of targets.entries()) {
        if (target.rotation !== undefined)
          rotations.push(offset + (target.bound !== undefined ? 1 : (target.axes?.length ?? 3)));
        offset += opening !== undefined
          ? opening.misses.goals[i]!.length
          : (target.bound !== undefined ? 1 : (target.axes?.length ?? 3)) +
            (target.rotation !== undefined ? 3 : 0) +
            (target.normal !== undefined ? 2 : 0);
      }
    }
    function coordinate(i: number, value: number): number {
      return Math.max(low[i]!, Math.min(value, high[i]!));
    }
    function pose(x: readonly number[]): Float64Array {
      if (active === undefined)
        return Float64Array.from(x, (v: number, i: number): number => v * units[i]!);
      const out: Float64Array = Float64Array.from(seed);
      for (let k: number = 0; k < active.length; ++k) {
        const idx: number = active[k]!;
        out[idx] = x[k]! * units[idx]!;
      }
      return out;
    }
    const descend: ReturnType<typeof AutoMovieCoreKinematics.prepareFitDigitDescent> =
      AutoMovieCoreKinematics.prepareFitDigitDescent(start.length, {
        step: AutoMovieCoreRomTolerance,
        tolerance: (): number => stopBand,
        stopAtTolerance: true,
        skipFinalJacobian: true,
        maxIterations: 50,
        functionTolerance: 1e-6,
        admitted: (
          _x: readonly number[],
          reading: IAutoMovieFitDigitDescent.IReading,
        ): boolean => {
          const evaluation: IHumanBodyFitMeritEvaluation | undefined = evaluations.get(reading);
          if (evaluation === undefined || !merit.holds(evaluation.misses))
            return false;
          admittedEvaluation = evaluation;
          return true;
        },
        project: (x: readonly number[]): number[] =>
          x.map((v: number, i: number): number => coordinate(i, v)),
        projectCoordinate: coordinate,
        read: (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
          if (rows === undefined)
            return { primary: merit.supportResidual(pose(x)), secondary: [] };
          const reuseOpening: boolean =
            !openingUsed && opening !== undefined &&
            x.every((v: number, i: number): boolean => v === start[i]);
          if (reuseOpening) openingUsed = true;
          const evaluation: IHumanBodyFitMeritEvaluation = reuseOpening
            ? opening!
            : merit.evaluate(pose(x));
          const primary: number[] = [];
          const goalMisses: readonly (readonly number[])[] = evaluation.misses.goals;
          for (let g: number = 0; g < goalMisses.length; ++g) {
            const gm: readonly number[] = goalMisses[g]!;
            for (let j: number = 0; j < gm.length; ++j) primary.push(gm[j]!);
          }
          // humanFitTargetSlopesRotation differentiates -Log(goal current^-1).
          for (let ri: number = 0; ri < rotations.length; ++ri) {
            const first: number = rotations[ri]!;
            for (let i: number = first; i < first + 3; ++i)
              primary[i] = -primary[i]!;
          }
          const gaps: readonly (typeof evaluation.gaps)[number][] = evaluation.gaps;
          const activeGaps: number[] = [];
          for (let g: number = 0; g < gaps.length; ++g) {
            const d: number = gaps[g]!.distance;
            if (d < 0) {
              activeGaps.push(g);
              primary.push(d);
            }
          }
          // Emit only active (penetrating or touching) floor witness rows:
          // inactive rows contribute 0 to both `squared(r1)` and `J1^T J1`
          // (`prepareDescendDigitTasks`), cutting ~400 zero rows to ~10 active.
          const touching: readonly number[] = evaluation.touching;
          const heights: readonly number[] = evaluation.r.heights;
          const activeFloor: number[] = [];
          for (let c: number = 0; c < heights.length; ++c) {
            const h: number = heights[c]!;
            if (h < 0) {
              activeFloor.push(c);
              primary.push(h);
            }
          }
          for (let t: number = 0; t < touching.length; ++t) {
            const c: number = touching[t]!;
            const h: number = heights[c]!;
            if (h >= 0) {
              activeFloor.push(c);
              primary.push(h);
            }
          }
          const reading: IAutoMovieFitDigitDescent.IReading = {
            primary,
            secondary: [],
            jacobian: (): number[][] =>
              jacobian(evaluation, rows, active, activeFloor, activeGaps),
          };
          evaluations.set(reading, evaluation);
          return reading;
        },
      });
    const solved: number[] = descend(start);
    if (admittedEvaluation !== undefined) return admittedEvaluation;
    const result: IHumanBodyFitMeritEvaluation = merit.evaluate(pose(solved));
    return merit.holds(result.misses) ? result : undefined;
  };
}
