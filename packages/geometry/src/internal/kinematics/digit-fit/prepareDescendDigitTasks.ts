import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import type { IIncrementalLdlFactor } from "../../dense-linear-algebra/IIncrementalLdlFactor";
import { prepareDenseCholesky } from "../../dense-linear-algebra/prepareDenseCholesky";
import { prepareDenseSolver } from "../../dense-linear-algebra/prepareDenseSolver";
import { prepareIncrementalLdl } from "../../dense-linear-algebra/prepareIncrementalLdl";
import { solveDenseSystem } from "../../dense-linear-algebra/solveDenseSystem";
import type { DigitTaskDescentTermination } from "./DigitTaskDescentTermination";
import type { IActiveSetLdpResult } from "./IActiveSetLdpResult";
import type { IDigitTaskDescentProps } from "./IDigitTaskDescentProps";
import type { IDigitTaskDescentResult } from "./IDigitTaskDescentResult";
import type { ILinearization } from "./ILinearization";
import type { IManifoldBlock } from "./IManifoldBlock";
import type { IServedGoalStep } from "./IServedGoalStep";
import { damped } from "./damped";
import { differenceManifold } from "./differenceManifold";
import { gram } from "./gram";
import { prepareJacobian } from "./prepareJacobian";
import { prepareServedGoalStep } from "./prepareServedGoalStep";
import { retractManifold } from "./retractManifold";
import { solveActiveSetLdp } from "./solveActiveSetLdp";
import { squared } from "./squared";
import { times } from "./times";

/**
 * Prepare the projected task-priority Levenberg-Marquardt descent and retain
 * the primary linearization, termination reason and evaluation metrics at its
 * final accepted point.
 *
 * Trust-region acceptance (`rho > minRelativeDecrease`), Nielsen radius
 * updates (`radius / max(1/3, 1 - (2*rho - 1)^3)`), Marquardt diagonal scaling
 * (`clamp(diag(J^T J), minDiagonal, maxDiagonal) / radius`, with each entry
 * kept at its greatest so far as MINPACK `lmder` does), invalid-step counting and relative convergence tolerances follow Ceres Solver
 * (`ceres-solver/ceres-solver@70d6efc7c7`, BSD-3-Clause,
 * `include/ceres/solver.h:264,274-294,308-319`,
 * `include/ceres/numeric_diff_options.h:46`,
 * `internal/ceres/levenberg_marquardt_strategy.cc:82-95,158-171`,
 * `internal/ceres/trust_region_minimizer.cc:431-485,670-765,801-826`,
 * `internal/ceres/trust_region_step_evaluator.cc:56-63`).
 *
 * The damped null-space complement follows Chiaverini (IEEE TRA 13(3), 1997)
 * generalized to non-scalar diagonal damping `D^2` (`N = A^{-1} D^2`), strict
 * task hierarchy and active-set inequalities follow Escande, Mansard and
 * Wieber (IJRR 2014, §1.3), and the projected active set follows Kanzow,
 * Yamashita and Fukushima (2004).
 */
export function prepareDescendDigitTasks(
  n: number,
  project: IAutoMovieFitDigitDescent.IProps["project"],
  step?: number,
): (props: IDigitTaskDescentProps) => IDigitTaskDescentResult {
  const completeJacobian: ReturnType<typeof prepareJacobian> = prepareJacobian(
    n,
    project,
    step,
  );
  let sharedBusy: boolean = false;
  const sharedActive: Uint8Array = new Uint8Array(n);
  const sharedStepInput: number[] = new Array<number>(n);
  const sharedCholeskyLower: Float64Array = new Float64Array(n * n);
  const sharedSecondaryCholeskyLower: Float64Array = new Float64Array(n * n);
  const sharedPrimaryGradient: Float64Array = new Float64Array(n);
  const sharedSecondaryGradient: Float64Array = new Float64Array(n);
  const sharedPlaces: number[] = new Array<number>(n);
  const sharedProbe: number[] = new Array<number>(n);
  const sharedGramActive: Int32Array = new Int32Array(n);
  const sharedGramValues: Float64Array = new Float64Array(n);
  const sharedPurePrimaryGradient: Float64Array = new Float64Array(n);
  const sharedD2: number[] = new Array<number>(n);
  const sharedActualH: number[] = new Array<number>(n);
  const sharedActualFullStep: number[] = new Array<number>(n);
  const sharedDiagonal: number[] = new Array<number>(n);
  const sharedScaling: Float64Array = new Float64Array(n);
  const sharedGoalScaling: Float64Array = new Float64Array(n);
  let sharedLdl: IIncrementalLdlFactor | undefined;
  let sharedLdlDim: number = 0;
  let sharedLdlCap: number = 0;
  let sharedLdpFloat: Float64Array = new Float64Array(0);
  let sharedLdpFlags: Uint8Array = new Uint8Array(0);
  return (props: IDigitTaskDescentProps): IDigitTaskDescentResult => {
    const ownShared: boolean = !sharedBusy;
    if (ownShared) sharedBusy = true;
    const active: Uint8Array = ownShared ? sharedActive : new Uint8Array(n);
    const stepInput: number[] = ownShared
      ? sharedStepInput
      : new Array<number>(n);
    const choleskyLower: Float64Array = ownShared
      ? sharedCholeskyLower
      : new Float64Array(n * n);
    const secondaryCholeskyLower: Float64Array = ownShared
      ? sharedSecondaryCholeskyLower
      : new Float64Array(n * n);
    const primaryGradient: Float64Array = ownShared
      ? sharedPrimaryGradient
      : new Float64Array(n);
    const secondaryGradient: Float64Array = ownShared
      ? sharedSecondaryGradient
      : new Float64Array(n);
    const places: number[] = ownShared ? sharedPlaces : new Array<number>(n);
    const probe: number[] = ownShared ? sharedProbe : new Array<number>(n);
    const gramActive: Int32Array = ownShared
      ? sharedGramActive
      : new Int32Array(n);
    const gramValues: Float64Array = ownShared
      ? sharedGramValues
      : new Float64Array(n);
    const purePrimaryGradient: Float64Array = ownShared
      ? sharedPurePrimaryGradient
      : new Float64Array(n);
    const d2Buf: number[] = ownShared ? sharedD2 : new Array<number>(n);
    const actualHBuf: number[] = ownShared
      ? sharedActualH
      : new Array<number>(n);
    const actualFullStepBuf: number[] = ownShared
      ? sharedActualFullStep
      : new Array<number>(n);
    const diagonalBuf: number[] = ownShared
      ? sharedDiagonal
      : new Array<number>(n);

    let localLdpFloat: Float64Array = ownShared
      ? sharedLdpFloat
      : new Float64Array(0);
    let localLdpFlags: Uint8Array = ownShared
      ? sharedLdpFlags
      : new Uint8Array(0);

    function acquireLdl(
      dim: number,
      maxActive: number,
    ): IIncrementalLdlFactor {
      if (ownShared) {
        if (
          sharedLdl === undefined ||
          sharedLdlDim !== dim ||
          sharedLdlCap < maxActive
        ) {
          sharedLdl = prepareIncrementalLdl({
            maxDimension: dim,
            maxActive,
          });
          sharedLdlDim = dim;
          sharedLdlCap = maxActive;
        }
        return sharedLdl;
      }
      return prepareIncrementalLdl({ maxDimension: dim, maxActive });
    }

    function ensureLdpFloat(needed: number): Float64Array {
      if (localLdpFloat.length < needed) {
        localLdpFloat = new Float64Array(needed);
        if (ownShared) sharedLdpFloat = localLdpFloat;
      }
      return localLdpFloat;
    }

    function ensureLdpFlags(needed: number): Uint8Array {
      if (localLdpFlags.length < needed) {
        localLdpFlags = new Uint8Array(needed);
        if (ownShared) sharedLdpFlags = localLdpFlags;
      }
      return localLdpFlags;
    }

    const parameterTolerance: number =
      props.parameterTolerance ?? DEFAULT_PARAMETER_TOLERANCE;
    const functionTolerance: number =
      props.functionTolerance ?? DEFAULT_FUNCTION_TOLERANCE;
    const gradientTolerance: number =
      props.gradientTolerance ?? DEFAULT_GRADIENT_TOLERANCE;
    const minRelativeDecrease: number =
      props.minRelativeDecrease ?? DEFAULT_MIN_RELATIVE_DECREASE;
    const initialRadius: number = props.initialRadius ?? DEFAULT_INITIAL_RADIUS;
    const maxRadius: number = props.maxRadius ?? DEFAULT_MAX_RADIUS;
    const minRadius: number = props.minRadius ?? DEFAULT_MIN_RADIUS;
    const minDiagonal: number = props.minDiagonal ?? DEFAULT_MIN_DIAGONAL;
    const maxDiagonal: number = props.maxDiagonal ?? DEFAULT_MAX_DIAGONAL;
    const maxConsecutiveInvalidSteps: number =
      props.maxConsecutiveInvalidSteps ?? DEFAULT_MAX_CONSECUTIVE_INVALID_STEPS;
    const maxIterations: number = props.maxIterations ?? Infinity;
    const manifolds: readonly IManifoldBlock[] | undefined = props.manifolds;
    const prepareCallback: IDigitTaskDescentProps["prepare"] = props.prepare;

    let iterations: number = 0;
    let acceptedSteps: number = 0;
    let rejectedSteps: number = 0;
    let residualEvaluations: number = 0;
    let jacobianAssemblies: number = 0;
    let finalGainRatio: number | null = null;
    let radius: number = initialRadius;
    let maxProjectedGradient: number = 0;

    function readCounted(
      at: readonly number[],
      needJacobian: boolean,
      isNewPoint: boolean,
    ): IAutoMovieFitDigitDescent.IReading {
      prepareCallback?.(at, needJacobian, isNewPoint);
      ++residualEvaluations;
      return props.read(at);
    }

    function resultOf(
      x: number[],
      r1: readonly number[],
      r2: readonly number[],
      ineq: readonly number[],
      primaryJacobian: readonly (readonly number[])[],
      termination: DigitTaskDescentTermination,
      singular: boolean,
    ): IDigitTaskDescentResult {
      return {
        values: x,
        primary: r1,
        secondary: r2,
        inequalities: ineq,
        primaryJacobian,
        termination,
        singular,
        metrics: {
          iterations,
          acceptedSteps,
          rejectedSteps,
          residualEvaluations,
          jacobianAssemblies,
          finalGainRatio,
          finalRadius: radius,
          primaryNorm: Math.sqrt(squared(r1)),
          secondaryNorm: Math.sqrt(squared(r2)),
          maxInequalityViolation: maxViolation(ineq),
          maxProjectedGradient,
        },
      };
    }

    try {
      let x: number[] = [...project(props.start)];
      const deferOpeningJacobian: boolean =
        n === 0 ||
        (props.skipFinalJacobian === true &&
          (props.admitted !== undefined || maxIterations <= 0));
      const opening: IAutoMovieFitDigitDescent.IReading = readCounted(
        x,
        !deferOpeningJacobian,
        true,
      );
      let r1: number[] = [...opening.primary];
      let ineq: number[] =
        opening.inequalities !== undefined ? [...opening.inequalities] : [];
      let r2: number[] = [...opening.secondary];
      if (
        hasOverflow(x) ||
        hasOverflow(r1) ||
        hasOverflow(ineq) ||
        hasOverflow(r2)
      )
        return resultOf(x, r1, r2, ineq, [], "nonfinite", false);
      if (n === 0)
        return resultOf(
          x,
          r1,
          r2,
          ineq,
          r1.map((): number[] => []),
          "emptyFreeSet",
          false,
        );
      if (
        r2.length === 0 &&
        maxViolation(ineq) <= 0 &&
        props.skipFinalJacobian === true &&
        props.admitted?.(x, opening) === true
      )
        return resultOf(x, r1, r2, ineq, [], "admitted", false);
      if (
        props.skipFinalJacobian === true &&
        maxIterations <= 0
      )
        return resultOf(x, r1, r2, ineq, [], "maxIterations", false);

      function together(at: readonly number[]): number[] {
        const reading: IAutoMovieFitDigitDescent.IReading = readCounted(
          at,
          false,
          true,
        );
        return reading.inequalities !== undefined &&
          reading.inequalities.length !== 0
          ? [...reading.primary, ...reading.inequalities, ...reading.secondary]
          : [...reading.primary, ...reading.secondary];
      }

      function jacobian(
        at: readonly number[],
        reading: IAutoMovieFitDigitDescent.IReading,
      ): number[][] {
        ++jacobianAssemblies;
        const current: number[] =
          reading.inequalities !== undefined &&
          reading.inequalities.length !== 0
            ? [...reading.primary, ...reading.inequalities, ...reading.secondary]
            : [...reading.primary, ...reading.secondary];
        return (
          reading.jacobian?.() ??
          props.jacobian?.(at) ??
          completeJacobian(
            together,
            at,
            reading.jacobianColumns?.(),
            current,
            manifolds === undefined ? props.projectCoordinate : undefined,
            props.relativeStepSize,
            manifolds,
          )
        );
      }

      if (deferOpeningJacobian) prepareCallback?.(x, true, false);
      let J: number[][] = jacobian(x, opening);
      let J1: number[][] = J.slice(0, r1.length);
      let JIneq: number[][] =
        ineq.length === 0 ? [] : J.slice(r1.length, r1.length + ineq.length);
      let J2: number[][] = J.slice(r1.length + ineq.length);

      if (
        r2.length === 0 &&
        maxViolation(ineq) <= 0 &&
        props.admitted?.(x, opening) === true
      )
        return resultOf(x, r1, r2, ineq, J1, "admitted", false);
      if (maxIterations <= 0)
        return resultOf(x, r1, r2, ineq, J1, "maxIterations", false);

      // A soft row adds its unit slack to its squared length in the damped
      // metric, which Marquardt scaling bounds by the radius times the count of
      // variables. At 1 / sqrt(epsilon) half the digits of the slack remain,
      // and the damping left slows a step by sqrt(epsilon) only.
      const greatestRadius: number =
        ineq.length === 0
          ? maxRadius
          : Math.min(maxRadius, 1 / Math.sqrt(Number.EPSILON));
      const scaling: Float64Array = ownShared
        ? sharedScaling.fill(0)
        : new Float64Array(n);
      const goalScaling: Float64Array = ownShared
        ? sharedGoalScaling.fill(0)
        : new Float64Array(n);
      let decreaseFactor: number = 2;
      let consecutiveInvalidSteps: number = 0;
      let stopReason: DigitTaskDescentTermination = "gradient";

      function linearized(
        prevActiveIneq: readonly number[],
        lastFullH: readonly number[] | null,
      ): ILinearization | null {
        const met: number = props.tolerance(x, J1);
        const primarySquared: number = squared(r1);
        const secondarySquared: number = squared(r2);
        const maxIneq: number = maxViolation(ineq);
        const met1: boolean = Math.sqrt(primarySquared) <= met && maxIneq <= 0;
        const served: boolean = J2.length !== 0 && met1;
        // A one-sided square vanishes at its boundary, so its descent stops
        // on the violated side. Until the level is served, each row aims
        // inside by what the shortest step the descent resolves changes it.
        const reach: number = parameterTolerance * (1 + vectorNorm(x));
        const margins: number[] = JIneq.map(
          (row: number[]): number => reach * vectorNorm(row),
        );
        const aimed: number[] = served
          ? ineq
          : ineq.map((value: number, k: number): number => value + margins[k]!);
        const inequalitySquared: number = positiveSquared(aimed);
        // Detects the solver's own arithmetic overflow.
        if (
          overflowsBinary64(primarySquared) ||
          overflowsBinary64(inequalitySquared) ||
          overflowsBinary64(secondarySquared)
        ) {
          stopReason = "nonfinite";
          return null;
        }
        if (J2.length === 0 && props.stopAtTolerance === true && met1) {
          stopReason = "tolerance";
          return null;
        }
        const useSecondary: boolean =
          J2.length !== 0 && (served || props.secondaryAfterPrimary !== true);
        if (served && secondarySquared === 0) {
          stopReason = "tolerance";
          return null;
        }

        // Active-set row selection for inequalities (Escande, Mansard & Wieber 2014).
        const activeInequalities: number[] = [];
        for (let k: number = 0; k < aimed.length; ++k) {
          const val: number = aimed[k]!;
          if (val > 0) {
            activeInequalities.push(k);
          } else if (
            val === 0 &&
            lastFullH !== null &&
            prevActiveIneq.includes(k)
          ) {
            const row: readonly number[] = JIneq[k]!;
            let gh: number = 0;
            for (let i: number = 0; i < n; ++i) gh += row[i]! * lastFullH[i]!;
            if (gh > 0) activeInequalities.push(k);
          }
        }

        const effectivePrimary: number[] =
          activeInequalities.length === 0
            ? r1
            : [
                ...r1,
                ...activeInequalities.map((k: number): number => aimed[k]!),
              ];
        const effectiveJacobian: number[][] =
          activeInequalities.length === 0
            ? J1
            : [
                ...J1,
                ...activeInequalities.map((k: number): number[] => JIneq[k]!),
              ];

        const primaryRows: number[][] = [];
        const purePrimaryRows: number[][] = [];
        active.fill(0);
        primaryGradient.fill(0);
        purePrimaryGradient.fill(0);
        for (let r: number = 0; r < effectiveJacobian.length; ++r) {
          const row: number[] = effectiveJacobian[r]!;
          let present: boolean = false;
          for (let i: number = 0; i < n; ++i) {
            const slope: number = row[i]!;
            if (slope === 0) continue;
            present = true;
            active[i] = 1;
            primaryGradient[i] =
              primaryGradient[i]! + slope * effectivePrimary[r]!;
          }
          if (present) primaryRows.push(row);
        }
        if (ineq.length > 0) {
          for (let r: number = 0; r < J1.length; ++r) {
            const row: number[] = J1[r]!;
            let present: boolean = false;
            for (let i: number = 0; i < n; ++i) {
              const slope: number = row[i]!;
              if (slope === 0) continue;
              present = true;
              purePrimaryGradient[i] =
                purePrimaryGradient[i]! + slope * r1[r]!;
            }
            if (present) purePrimaryRows.push(row);
          }
          // Ensure variables appearing only in inactive inequalities stay in
          // the free set when inequalities are present.
          for (let k: number = 0; k < JIneq.length; ++k) {
            const row: number[] = JIneq[k]!;
            for (let i: number = 0; i < n; ++i) {
              if (row[i] !== 0) active[i] = 1;
            }
          }
        }
        const hasSecondaryGradient: boolean = useSecondary && served;
        if (useSecondary) {
          secondaryGradient.fill(0);
          for (let r: number = 0; r < J2.length; ++r) {
            const row: number[] = J2[r]!;
            const residual: number = r2[r]!;
            for (let i: number = 0; i < n; ++i) {
              const slope: number = row[i]!;
              if (slope === 0) continue;
              active[i] = 1;
              secondaryGradient[i] =
                secondaryGradient[i]! + slope * residual;
            }
          }
        }

        // Projected gradient max-norm (Ceres solver.h:313) & Kanzow-Yamashita-Fukushima active set.
        const free: number[] = [];
        maxProjectedGradient = 0;
        if (manifolds !== undefined) {
          let gSq: number = 0;
          for (let i: number = 0; i < n; ++i) {
            if (active[i] === 0) continue;
            const g: number = hasSecondaryGradient
              ? secondaryGradient[i]!
              : primaryGradient[i]!;
            gSq += g * g;
          }
          const gNorm: number = Math.sqrt(gSq);
          const probeScale: number = gNorm > 0.5 ? 0.5 / gNorm : 1;
          for (let i: number = 0; i < n; ++i) {
            const g: number =
              active[i] === 0
                ? 0
                : hasSecondaryGradient
                  ? secondaryGradient[i]!
                  : primaryGradient[i]!;
            probe[i] = -probeScale * g;
          }
          const projectedProbe: number[] = project(
            retractManifold(x, probe, manifolds),
          );
          const tangentDiff: number[] = differenceManifold(
            projectedProbe,
            x,
            manifolds,
            n,
          );
          for (let i: number = 0; i < n; ++i) {
            if (active[i] === 0) continue;
            const g: number = hasSecondaryGradient
              ? secondaryGradient[i]!
              : primaryGradient[i]!;
            if (g === 0) {
              free.push(i);
              continue;
            }
            const pg: number = Math.abs(tangentDiff[i]!) / probeScale;
            if (pg > maxProjectedGradient) maxProjectedGradient = pg;
            if (pg > 0) free.push(i);
          }
        } else {
          let projectedAll: number[] | null = null;
          if (props.projectCoordinate === undefined) {
            for (let i: number = 0; i < n; ++i) {
              const g: number =
                active[i] === 0
                  ? 0
                  : hasSecondaryGradient
                    ? secondaryGradient[i]!
                    : primaryGradient[i]!;
              probe[i] = x[i]! - g;
            }
            projectedAll = project(probe);
          }
          for (let i: number = 0; i < n; ++i) {
            if (active[i] === 0) continue;
            const g: number = hasSecondaryGradient
              ? secondaryGradient[i]!
              : primaryGradient[i]!;
            if (g === 0) {
              free.push(i);
              continue;
            }
            const projectedValue: number =
              props.projectCoordinate !== undefined
                ? props.projectCoordinate(i, x[i]! - g)
                : projectedAll![i]!;
            const pg: number = Math.abs(x[i]! - projectedValue);
            if (pg > maxProjectedGradient) maxProjectedGradient = pg;
            if (pg > 0) free.push(i);
          }
        }

        // Ceres GradientToleranceReached (trust_region_minimizer.cc:688-702).
        // The gradient of a violated row is its excess times its slope, so a
        // gentle slope hides an excess. The step then decides instead.
        const checkGradientStop: boolean =
          maxIneq <= 0 &&
          (!useSecondary || served || props.secondaryAfterPrimary === true);
        if (checkGradientStop && maxProjectedGradient <= gradientTolerance) {
          if (free.length === 0) {
            stopReason = "emptyFreeSet";
            return null;
          }
          // When Phase 1 is not served but gradient is already stationary, stop.
          // When Phase 2 is served, check secondary projected gradient too.
          if (
            !served ||
            J2.length === 0 ||
            maxProjectedGradient <= gradientTolerance
          ) {
            // Only stop when no unserved secondary task has nonzero gradient.
            if (!useSecondary || served) {
              stopReason = "gradient";
              return null;
            }
          }
        }

        if (free.length === 0) {
          stopReason = "emptyFreeSet";
          return null;
        }

        const freeCount: number = free.length;
        places.fill(-1);
        for (let place: number = 0; place < freeCount; ++place)
          places[free[place]!] = place;
        const right: number[] = new Array<number>(freeCount);
        for (let place: number = 0; place < freeCount; ++place)
          right[place] = -primaryGradient[free[place]!]!;

        const G: number[][] = gram(primaryRows, free, gramActive, gramValues);
        // Marquardt diagonal scaling, clamped as Ceres does
        // (levenberg_marquardt_strategy.cc:82-95). Each variable keeps the
        // greatest scale it has had in this descent (More 1978; MINPACK lmder,
        // cminpack 2cc0805e0d fortran/lmder.f, "rescale if necessary"). One
        // active row leaves the variables it barely turns unscaled otherwise:
        // their steps grow as the inverse of the slope, overshoot from side to
        // side and hold the radius down.
        diagonalBuf.length = freeCount;
        const diagonal: number[] = diagonalBuf;
        for (let p: number = 0; p < freeCount; ++p) {
          const entry: number = Math.min(
            maxDiagonal,
            Math.max(minDiagonal, G[p]![p]!, scaling[free[p]!]!),
          );
          scaling[free[p]!] = entry;
          diagonal[p] = entry;
        }

        let primaryOnlyGram: number[][];
        let primaryOnlyRight: number[];
        if (ineq.length > 0 && activeInequalities.length > 0) {
          primaryOnlyGram = gram(purePrimaryRows, free, gramActive, gramValues);
          primaryOnlyRight = new Array<number>(freeCount);
          for (let place: number = 0; place < freeCount; ++place)
            primaryOnlyRight[place] = -purePrimaryGradient[free[place]!]!;
        } else {
          primaryOnlyGram = G;
          primaryOnlyRight = right;
        }

        let local: number[];
        let secondary: number[][];
        if (useSecondary) {
          local = new Array<number>(freeCount);
          for (let place: number = 0; place < freeCount; ++place)
            local[place] = place;
          secondary = new Array<number[]>(J2.length);
          for (let r: number = 0; r < J2.length; ++r) {
            const row: number[] = J2[r]!;
            const outRow: number[] = new Array<number>(freeCount);
            for (let place: number = 0; place < freeCount; ++place)
              outRow[place] = row[free[place]!]!;
            secondary[r] = outRow;
          }
        } else {
          local = [];
          secondary = [];
        }

        return {
          met,
          convergenceStep: props.convergenceStep?.(J1) ?? null,
          served,
          primarySquared,
          aimed,
          margins,
          inequalitySquared,
          secondarySquared,
          maxInequalityViolation: maxIneq,
          maxProjectedGradient,
          activeInequalities,
          effectivePrimary,
          effectiveJacobian,
          free,
          local,
          places,
          gram: G,
          diagonal,
          right,
          primaryOnlyGram,
          primaryOnlyDiagonal: diagonal,
          primaryOnlyRight,
          secondary,
        };
      }

      let linearization: ILinearization | null = linearized([], null);
      if (linearization === null)
        return resultOf(x, r1, r2, ineq, J1, stopReason, false);

      while (linearization !== null && iterations < maxIterations) {
        ++iterations;
        const {
          met,
          served,
          primarySquared,
          aimed,
          margins,
          inequalitySquared,
          secondarySquared,
          activeInequalities,
          effectivePrimary,
          effectiveJacobian,
          free,
          local,
          places: freePlaces,
          gram: G,
          diagonal,
          right,
          primaryOnlyGram,
          primaryOnlyRight,
          secondary: J2f,
        }: ILinearization = linearization;

        const m: number = free.length;
        d2Buf.length = m;
        const d2: number[] = d2Buf;
        let d2Overflow: boolean = false;
        for (let p: number = 0; p < m; ++p) {
          const v: number = diagonal[p]! / radius;
          // Detects the solver's own arithmetic overflow.
          if (overflowsBinary64(v)) {
            d2Overflow = true;
            break;
          }
          d2[p] = v;
        }
        if (d2Overflow)
          return resultOf(x, r1, r2, ineq, J1, "minRadius", false);

        // When linearized inequalities exist, solve the exact trust-region
        // one-sided convex QP
        //   min_h 0.5 ||J1 h + r1||^2 + 0.5 ||max(0, C h + c)||^2 + 0.5 h^T diag(d2) h
        // via DAQP soft-constraint incremental LDL^T (prepareIncrementalLdl,
        // rho_i = 1 / ||L^-1 C_i^T||^2) using the full Marquardt diagonal `d2`
        // (including active inequality curvature so trust-region damping never
        // collapses when J1 is zero).
        let ldpSolved: boolean = false;
        let h1: number[] = [];
        let choleskyPure: ((rhs: readonly number[]) => number[]) | null = null;
        let choleskyPrimary: ((rhs: readonly number[]) => number[]) | null = null;
        let solvePrimary: ((rhs: readonly number[]) => number[]) | null = null;

        // Below a served level with inequalities, the goal's own program holds
        // the level. Otherwise the level's step comes first.
        const onward: boolean = served && ineq.length > 0;
        let goalStep: IServedGoalStep | null = null;
        if (onward) {
          const goalGram: number[][] = gram(J2f, local, gramActive, gramValues);
          const goalDamping: number[] = new Array<number>(m);
          for (let p: number = 0; p < m; ++p) {
            const entry: number = Math.min(
              maxDiagonal,
              Math.max(minDiagonal, goalGram[p]![p]!, goalScaling[free[p]!]!),
            );
            goalScaling[free[p]!] = entry;
            goalDamping[p] = entry / radius;
          }
          goalStep = prepareServedGoalStep({
            goal: J2f,
            residual: r2,
            gram: goalGram,
            damping: goalDamping,
            primary: J1,
            primaryGram: primaryOnlyGram,
            primaryDamping: d2,
            primaryLower: choleskyLower,
            inequalityRows: JIneq,
            inequalities: ineq,
            free,
            lower: secondaryCholeskyLower,
            ldl: acquireLdl(m, Math.max(m + 2, ineq.length + 2)),
          });
        }

        if (ineq.length > 0 && !onward) {
          choleskyPure =
            prepareDenseCholesky(primaryOnlyGram, d2, choleskyLower);
          if (choleskyPure !== null) {
            const hUnc: number[] = choleskyPure(primaryOnlyRight);
            const qCount: number = ineq.length;
            const ldlWorkspace: IIncrementalLdlFactor = acquireLdl(
              m,
              Math.max(m + 2, qCount + 2),
            );
            const workLen: number = m + qCount + 1;
            const ldp: IActiveSetLdpResult = solveActiveSetLdp(
              m,
              choleskyLower,
              hUnc,
              JIneq,
              free,
              aimed,
              ldlWorkspace,
              undefined,
              1,
              ensureLdpFloat(2 * qCount + 2 * m + 3 * workLen + qCount * m),
              ensureLdpFlags(2 * qCount),
            );
            if (ldp.status === "optimal") {
              ldpSolved = true;
              h1 = ldp.h;
            }
          }
        }

        if (!ldpSolved && !onward) {
          // Primary damped system: (G + diag(D^2)) h1 = -g1.
          choleskyPrimary = prepareDenseCholesky(G, d2, choleskyLower);
          solvePrimary = choleskyPrimary ?? prepareDenseSolver(damped(G, d2));
          if (solvePrimary === null) {
            ++rejectedSteps;
            ++consecutiveInvalidSteps;
            if (consecutiveInvalidSteps >= maxConsecutiveInvalidSteps)
              return resultOf(x, r1, r2, ineq, J1, "singular", true);
            radius = radius / decreaseFactor;
            decreaseFactor *= 2;
            if (radius <= minRadius)
              return resultOf(x, r1, r2, ineq, J1, "minRadius", false);
            continue;
          }
          h1 = solvePrimary(right);
        }

        const goalMove: number[] | null = goalStep?.step() ?? null;
        let h: number[] = goalMove ?? h1;
        if (J2f.length !== 0 && !onward) {
          // Factor the full active primary+inequality Gram G + diag(d2) for the
          // secondary null-space projector N = (G + diag(d2))^{-1} diag(d2)
          // when inequalities were solved via primaryOnlyGram above.
          if (solvePrimary === null) {
            if (activeInequalities.length > 0) {
              choleskyPrimary = prepareDenseCholesky(G, d2, choleskyLower);
              solvePrimary =
                choleskyPrimary ?? prepareDenseSolver(damped(G, d2));
            } else if (choleskyPure !== null) {
              choleskyPrimary = choleskyPure;
              solvePrimary = choleskyPure;
            } else {
              choleskyPrimary = prepareDenseCholesky(
                primaryOnlyGram,
                d2,
                choleskyLower,
              );
              solvePrimary =
                choleskyPrimary ?? prepareDenseSolver(damped(primaryOnlyGram, d2));
            }
          }
          if (solvePrimary !== null) {
            const j2Rows: number = J2f.length;
            // Non-scalar Marquardt Chiaverini null-space projector:
            // A = G + diag(D^2) is SPD, so N = I - A^{-1} G = A^{-1} diag(D^2).
            // Note N is not symmetric; M = J2f * A^{-1} * diag(D^2), and
            // N * z = A^{-1} (diag(D^2) * z).
            if (choleskyPrimary !== null && j2Rows + 1 < m) {
              const M: number[][] = new Array<number[]>(j2Rows);
              const b: number[] = new Array<number>(j2Rows);
              for (let k: number = 0; k < j2Rows; ++k) {
                const row: number[] = J2f[k]!;
                const solved: number[] = choleskyPrimary(row);
                for (let c: number = 0; c < m; ++c)
                  solved[c] = solved[c]! * d2[c]!;
                M[k] = solved;
                let s: number = 0;
                for (let a: number = 0; a < m; ++a) s += row[a]! * h1[a]!;
                b[k] = r2[k]! + s;
              }
              const negGrad: number[] = times(M, local, b);
              for (let i: number = 0; i < negGrad.length; ++i)
                negGrad[i] = -negGrad[i]!;
              const secondaryGram: number[][] = gram(
                M,
                local,
                gramActive,
                gramValues,
              );
              const d2Sec: number[] = new Array<number>(m);
              for (let c: number = 0; c < m; ++c)
                d2Sec[c] =
                  Math.min(maxDiagonal, Math.max(minDiagonal, secondaryGram[c]![c]!)) /
                  radius;
              const solveSecondary:
                | ((rhs: readonly number[]) => number[])
                | null = prepareDenseCholesky(
                  secondaryGram,
                  d2Sec,
                  secondaryCholeskyLower,
                );
              const z: number[] | null =
                solveSecondary !== null
                  ? solveSecondary(negGrad)
                  : solveDenseSystem(damped(secondaryGram, d2Sec), negGrad);
              if (z !== null) {
                const weighted: number[] = new Array<number>(m);
                for (let c: number = 0; c < m; ++c)
                  weighted[c] = d2[c]! * z[c]!;
                const nz: number[] = choleskyPrimary(weighted);
                const combined: number[] = new Array<number>(m);
                for (let a: number = 0; a < m; ++a)
                  combined[a] = h1[a]! + nz[a]!;
                h = combined;
              }
            } else {
              const P: number[][] = new Array<number[]>(m);
              const colBuf: number[] = new Array<number>(m);
              for (let c: number = 0; c < m; ++c) {
                for (let r: number = 0; r < m; ++r) colBuf[r] = G[r]![c]!;
                P[c] = solvePrimary(colBuf);
              }
              const N: number[][] = new Array<number[]>(m);
              for (let a: number = 0; a < m; ++a) {
                const rowN: number[] = new Array<number>(m);
                for (let c: number = 0; c < m; ++c)
                  rowN[c] = (a === c ? 1 : 0) - P[c]![a]!;
                N[a] = rowN;
              }
              const M: number[][] = new Array<number[]>(j2Rows);
              const b: number[] = new Array<number>(j2Rows);
              for (let k: number = 0; k < j2Rows; ++k) {
                const row: number[] = J2f[k]!;
                const outM: number[] = new Array<number>(m);
                for (let c: number = 0; c < m; ++c) {
                  let s: number = 0;
                  for (let a: number = 0; a < m; ++a) s += row[a]! * N[a]![c]!;
                  outM[c] = s;
                }
                M[k] = outM;
                let s: number = 0;
                for (let a: number = 0; a < m; ++a) s += row[a]! * h1[a]!;
                b[k] = r2[k]! + s;
              }
              const negGrad: number[] = times(M, local, b);
              for (let i: number = 0; i < negGrad.length; ++i)
                negGrad[i] = -negGrad[i]!;
              const secondaryGram: number[][] = gram(
                M,
                local,
                gramActive,
                gramValues,
              );
              const d2Sec: number[] = new Array<number>(m);
              for (let c: number = 0; c < m; ++c)
                d2Sec[c] =
                  Math.min(maxDiagonal, Math.max(minDiagonal, secondaryGram[c]![c]!)) /
                  radius;
              const solveSecondary:
                | ((rhs: readonly number[]) => number[])
                | null = prepareDenseCholesky(
                  secondaryGram,
                  d2Sec,
                  secondaryCholeskyLower,
                );
              const z: number[] | null =
                solveSecondary !== null
                  ? solveSecondary(negGrad)
                  : solveDenseSystem(damped(secondaryGram, d2Sec), negGrad);
              if (z !== null) {
                const combined: number[] = new Array<number>(m);
                for (let a: number = 0; a < m; ++a) {
                  const rowN: number[] = N[a]!;
                  let s: number = 0;
                  for (let c: number = 0; c < m; ++c) s += rowN[c]! * z[c]!;
                  combined[a] = h1[a]! + s;
                }
                h = combined;
              }
            }
          }
        }

        if ((onward && goalMove === null) || hasOverflow(h)) {
          ++rejectedSteps;
          ++consecutiveInvalidSteps;
          if (consecutiveInvalidSteps >= maxConsecutiveInvalidSteps)
            return resultOf(x, r1, r2, ineq, J1, "singular", true);
          radius = radius / decreaseFactor;
          decreaseFactor *= 2;
          if (radius <= minRadius)
            return resultOf(x, r1, r2, ineq, J1, "minRadius", false);
          continue;
        }

        // Ceres model_cost_change = -(J * h)^T (r + 0.5 * J * h)
        // (trust_region_minimizer.cc:431-445), extended with exact one-sided
        // linearized inequality merit decrease when inequalities are present.
        function predictedDecrease(candidateH: readonly number[]): number {
          let change: number = 0;
          if (!served) {
            if (ineq.length === 0) {
              for (let r: number = 0; r < effectiveJacobian.length; ++r) {
                const row: readonly number[] = effectiveJacobian[r]!;
                let jh: number = 0;
                for (let p: number = 0; p < m; ++p)
                  jh += row[free[p]!]! * candidateH[p]!;
                change -= jh * (effectivePrimary[r]! + 0.5 * jh);
              }
            } else {
              for (let r: number = 0; r < J1.length; ++r) {
                const row: readonly number[] = J1[r]!;
                let jh: number = 0;
                for (let p: number = 0; p < m; ++p)
                  jh += row[free[p]!]! * candidateH[p]!;
                change -= jh * (r1[r]! + 0.5 * jh);
              }
              for (let k: number = 0; k < ineq.length; ++k) {
                const row: readonly number[] = JIneq[k]!;
                let jh: number = 0;
                for (let p: number = 0; p < m; ++p)
                  jh += row[free[p]!]! * candidateH[p]!;
                const cur: number = aimed[k]!;
                const curPos: number = cur > 0 ? cur : 0;
                const next: number = cur + jh;
                const nextPos: number = next > 0 ? next : 0;
                change += 0.5 * (curPos * curPos - nextPos * nextPos);
              }
            }
          } else {
            for (let r: number = 0; r < J2f.length; ++r) {
              const row: readonly number[] = J2f[r]!;
              let jh: number = 0;
              for (let p: number = 0; p < m; ++p)
                jh += row[p]! * candidateH[p]!;
              change -= jh * (r2[r]! + 0.5 * jh);
            }
          }
          return change;
        }

        let modelCostChange: number = predictedDecrease(h);
        // If an unserved secondary blend increased the linearized primary model,
        // fall back to the pure primary Gauss-Newton/LM step h1.
        if (
          !served &&
          h !== h1 &&
          (modelCostChange <= 0 ||
          overflowsBinary64(modelCostChange))
        ) {
          h = h1;
          modelCostChange = predictedDecrease(h);
        }

        let maxAbsH: number = 0;
        for (let p: number = 0; p < m; ++p) {
          const absV: number = Math.abs(h[p]!);
          if (absV > maxAbsH) maxAbsH = absV;
        }

        const xNorm: number = vectorNorm(x);
        const hNorm: number = vectorNorm(h);
        if (
          linearization.convergenceStep !== null &&
          maxAbsH <= linearization.convergenceStep
        )
          return resultOf(x, r1, r2, ineq, J1, "parameter", false);

        if (modelCostChange <= 0 || overflowsBinary64(modelCostChange)) {
          if (hNorm <= parameterTolerance * (xNorm + parameterTolerance))
            return resultOf(x, r1, r2, ineq, J1, "parameter", false);
          ++rejectedSteps;
          ++consecutiveInvalidSteps;
          if (consecutiveInvalidSteps >= maxConsecutiveInvalidSteps)
            return resultOf(x, r1, r2, ineq, J1, "singular", true);
          radius = radius / decreaseFactor;
          decreaseFactor *= 2;
          if (radius <= minRadius)
            return resultOf(x, r1, r2, ineq, J1, "minRadius", false);
          continue;
        }

        const currentCost: number = !served
          ? 0.5 * (primarySquared + inequalitySquared)
          : 0.5 * secondarySquared;

        let scale: number = 1;
        let trial: number[] = x;
        let t1: number[] = r1;
        let tIneq: number[] = ineq;
        let t2: number[] = r2;
        let t1Squared: number = primarySquared;
        let tIneqSquared: number = inequalitySquared;
        let t2Squared: number = secondarySquared;
        let tMaxIneq: number = linearization.maxInequalityViolation;
        let tried: IAutoMovieFitDigitDescent.IReading = opening;
        let actualCostChange: number = 0;
        let rho: number = 0;
        let accepted: boolean = false;
        let stepNorm: number = 0;
        let maxAbsStep: number = 0;
        let projectedClipped: boolean = false;
        actualHBuf.length = m;
        const actualH: number[] = actualHBuf;
        let actualFullStep: number[] = actualFullStepBuf;
        const minBacktrack: number = step ?? parameterTolerance;
        let moved: number[] = h;
        let excess: number = Infinity;

        for (;;) {
          if (manifolds !== undefined) {
            for (let i: number = 0; i < n; ++i) {
              const a: number = freePlaces[i]!;
              stepInput[i] = a < 0 ? 0 : moved[a]!;
            }
            const projected: readonly number[] = project(
              retractManifold(x, stepInput, manifolds),
            );
            trial = projected.slice();
            if (hasOverflow(trial))
              return resultOf(x, r1, r2, ineq, J1, "nonfinite", false);
            actualFullStep = differenceManifold(trial, x, manifolds, n);
          } else {
            for (let i: number = 0; i < n; ++i) {
              const a: number = freePlaces[i]!;
              stepInput[i] = a < 0 ? x[i]! : x[i]! + moved[a]!;
            }
            const projected: readonly number[] = project(stepInput);
            trial = projected.slice();
            if (hasOverflow(trial))
              return resultOf(x, r1, r2, ineq, J1, "nonfinite", false);
            for (let i: number = 0; i < n; ++i)
              actualFullStep[i] = trial[i]! - x[i]!;
          }
          let dxSq: number = 0;
          maxAbsStep = 0;
          projectedClipped = false;
          for (let i: number = 0; i < n; ++i) {
            const d: number = actualFullStep[i]!;
            const absD: number = Math.abs(d);
            if (absD > maxAbsStep) maxAbsStep = absD;
            dxSq += d * d;
          }
          for (let p: number = 0; p < m; ++p) {
            const d: number = actualFullStep[free[p]!]!;
            actualH[p] = d;
            if (
              Math.abs(d - moved[p]!) >
              1e-12 * Math.max(1, Math.abs(moved[p]!))
            )
              projectedClipped = true;
          }
          stepNorm = Math.sqrt(dxSq);

          tried = readCounted(trial, false, true);
          t1 = tried.primary.slice();
          tIneq =
            tried.inequalities !== undefined ? [...tried.inequalities] : [];
          t2 = tried.secondary.slice();
          if (hasOverflow(t1) || hasOverflow(tIneq) || hasOverflow(t2))
            return resultOf(x, r1, r2, ineq, J1, "nonfinite", false);
          t1Squared = squared(t1);
          tIneqSquared = positiveSquared(
            tIneq.map((value: number, k: number): number => value + margins[k]!),
          );
          t2Squared = squared(t2);
          tMaxIneq = maxViolation(tIneq);
          // Detects the solver's own arithmetic overflow.
          if (
            overflowsBinary64(t1Squared) ||
            overflowsBinary64(tIneqSquared) ||
            overflowsBinary64(t2Squared)
          )
            return resultOf(x, r1, r2, ineq, J1, "nonfinite", false);

          // Return a trial that a curved row put outside. The step was to leave
          // the primary where it stood, so only what it moved comes back. Half
          // the step leaves a quarter of such an excess, so a correction that
          // keeps more is worth less than halving.
          const left: number = Math.max(tMaxIneq, Math.sqrt(t1Squared) - met);
          if (goalStep !== null && left > 0 && left <= excess / 4) {
            const correction: number[] | null = goalStep.restore(
              Math.sqrt(t1Squared) > met
                ? t1.map((value, r) => value - r1[r]!)
                : null,
              tIneq.map(
                (value: number, k: number): number => value + margins[k]!,
              ),
            );
            if (correction !== null) {
              excess = left;
              moved = moved.map(
                (value: number, p: number): number => value + correction[p]!,
              );
              continue;
            }
          }

          const trialCost: number = !served
            ? 0.5 * (t1Squared + tIneqSquared)
            : 0.5 * t2Squared;
          actualCostChange = currentCost - trialCost;
          // Evaluate predicted decrease on the actual projected displacement
          // (trial - x) so box-bound clipping does not understate rho.
          const scaledModel: number =
            !projectedClipped && moved === h
              ? modelCostChange
              : predictedDecrease(actualH);
          rho = scaledModel > 0 ? actualCostChange / scaledModel : -Infinity;
          accepted = !served
            ? rho > minRelativeDecrease
            : Math.sqrt(t1Squared) <= met &&
              tMaxIneq <= 0 &&
              rho > minRelativeDecrease;
          if (
            accepted ||
            !served ||
            J2.length === 0 ||
            scale * maxAbsH <= 2 * minBacktrack
          )
            break;
          scale /= 2;
          moved = h.map((value: number): number => scale * value);
          excess = Infinity;
        }

        finalGainRatio = rho;

        if (accepted) {
          ++acceptedSteps;
          consecutiveInvalidSteps = 0;
          const fullH: number[] = actualFullStep.slice();
          x = trial;
          r1 = t1;
          ineq = tIneq;
          r2 = t2;

          // Ceres StepAccepted radius scaling (levenberg_marquardt_strategy.cc:158-163).
          const factor: number = 2 * rho - 1;
          radius = Math.min(
            greatestRadius,
            radius / Math.max(1 / 3, 1 - factor * factor * factor),
          );
          decreaseFactor = 2;

          const doneByAdmitted: boolean =
            r2.length === 0 &&
            tMaxIneq <= 0 &&
            props.admitted?.(x, tried) === true;
          const doneByTolerance: boolean =
            r2.length === 0 &&
            props.stopAtTolerance === true &&
            Math.sqrt(t1Squared) <= met &&
            tMaxIneq <= 0;
          const doneByParameter: boolean =
            stepNorm <= parameterTolerance * (xNorm + parameterTolerance) ||
            (linearization.convergenceStep !== null &&
              maxAbsStep <= linearization.convergenceStep);
          const doneByFunction: boolean =
            !projectedClipped &&
            (r2.length === 0 || served) &&
            actualCostChange <= functionTolerance * currentCost;

          const doneReason: DigitTaskDescentTermination | null = doneByAdmitted
            ? "admitted"
            : doneByTolerance
              ? "tolerance"
              : doneByParameter
                ? "parameter"
                : doneByFunction
                  ? "function"
                  : null;

          if (doneReason !== null) {
            if (props.skipFinalJacobian === true)
              return resultOf(x, r1, r2, ineq, [], doneReason, false);
            prepareCallback?.(x, true, false);
            J = jacobian(x, tried);
            J1 = J.slice(0, r1.length);
            return resultOf(x, r1, r2, ineq, J1, doneReason, false);
          }

          if (iterations >= maxIterations) {
            if (props.skipFinalJacobian === true)
              return resultOf(x, r1, r2, ineq, [], "maxIterations", false);
            prepareCallback?.(x, true, false);
            J = jacobian(x, tried);
            J1 = J.slice(0, r1.length);
            return resultOf(x, r1, r2, ineq, J1, "maxIterations", false);
          }

          prepareCallback?.(x, true, false);
          J = jacobian(x, tried);
          J1 = J.slice(0, r1.length);
          JIneq =
            ineq.length === 0
              ? []
              : J.slice(r1.length, r1.length + ineq.length);
          J2 = J.slice(r1.length + ineq.length);
          linearization = linearized(activeInequalities, fullH);
          if (linearization === null)
            return resultOf(x, r1, r2, ineq, J1, stopReason, false);
        } else {
          ++rejectedSteps;
          // Ceres StepRejected radius scaling (levenberg_marquardt_strategy.cc:165-169).
          radius = radius / decreaseFactor;
          decreaseFactor *= 2;
          if (radius <= minRadius)
            return resultOf(x, r1, r2, ineq, J1, "minRadius", false);
        }
      }

      return resultOf(x, r1, r2, ineq, J1, "maxIterations", false);
    } finally {
      if (ownShared) sharedBusy = false;
    }
  };
}
// Ceres Solver 70d6efc7c7 (BSD-3-Clause), include/ceres/solver.h:274-319.
const DEFAULT_INITIAL_RADIUS: number = 1e4;
const DEFAULT_MAX_RADIUS: number = 1e16;
const DEFAULT_MIN_RADIUS: number = 1e-32;
const DEFAULT_MIN_RELATIVE_DECREASE: number = 1e-3;
const DEFAULT_MIN_DIAGONAL: number = 1e-6;
const DEFAULT_MAX_DIAGONAL: number = 1e32;
const DEFAULT_MAX_CONSECUTIVE_INVALID_STEPS: number = 5;
const DEFAULT_FUNCTION_TOLERANCE: number = 1e-6;
const DEFAULT_GRADIENT_TOLERANCE: number = 1e-10;

const DEFAULT_PARAMETER_TOLERANCE: number = 1e-8;

function hasOverflow(values: readonly number[]): boolean {
  // Detects the solver's own arithmetic overflow.
  for (let i: number = 0; i < values.length; ++i)
    if (overflowsBinary64(values[i]!)) return true;
  return false;
}

function maxViolation(inequalities: readonly number[]): number {
  let worst: number = 0;
  for (let k: number = 0; k < inequalities.length; ++k) {
    const value: number = inequalities[k]!;
    if (value > worst) worst = value;
  }
  return worst;
}

function positiveSquared(inequalities: readonly number[]): number {
  let total: number = 0;
  for (let k: number = 0; k < inequalities.length; ++k) {
    const value: number = inequalities[k]!;
    if (value > 0) total += value * value;
  }
  return total;
}

function vectorNorm(values: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < values.length; ++i) {
    const value: number = values[i]!;
    sum += value * value;
  }
  return Math.sqrt(sum);
}
