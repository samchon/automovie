import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanBodyFitTypesBalance,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMovieMotionHumanSequentialConvex,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanJacobian } from "../arm-trajectory/kinematics/prepareReadHumanJacobian";
import { prepareHumanFitTargetsResidual } from "../fit-targets/prepareHumanFitTargetsResidual";
import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import type { IHumanQuadraticInteriorSessionSession } from "../quadratic/IHumanQuadraticInteriorSessionSession";
import type { IHumanQuadraticPreparationOwner } from "../quadratic/IHumanQuadraticPreparationOwner";
import { prepareHumanQuadraticInteriorBox } from "../quadratic/prepareHumanQuadraticInteriorBox";
import { prepareHumanQuadraticValue } from "../quadratic/prepareHumanQuadraticValue";
import { prepareHumanSequentialConvexMinimise } from "../sequential-convex/prepareHumanSequentialConvexMinimise";
import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import { HUMAN_BODY_FIT_PRICE } from "./HUMAN_BODY_FIT_PRICE";
import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "./HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
import { HUMAN_BODY_FIT_SEQUENTIAL_CONVEX } from "./HUMAN_BODY_FIT_SEQUENTIAL_CONVEX";
import type { HumanFloorBearing } from "./HumanFloorBearing";
import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";
import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { IHumanSupportOpening } from "./IHumanSupportOpening";
import type { IHumanBodyFitExterior } from "./exterior/IHumanBodyFitExterior";
import type { IHumanFitExteriorPair } from "./exterior/IHumanFitExteriorPair";
import { humanFitExteriorMiss } from "./exterior/humanFitExteriorMiss";
import { prepareHumanFitExteriorRow } from "./exterior/prepareHumanFitExteriorRow";
import { humanFitGoalsBounds } from "./goals/humanFitGoalsBounds";
import { humanFitGoalsDirections } from "./goals/humanFitGoalsDirections";
import { HumanFitPairs } from "./pairs/HumanFitPairs";
import type { IHumanFitPairsPair } from "./pairs/IHumanFitPairsPair";
import { prepareHumanFitPairRow } from "./pairs/prepareHumanFitPairRow";
import type { Fixed } from "./prepare-human-body-fit-fit/Fixed";
import type { IEvaluation } from "./prepare-human-body-fit-fit/IEvaluation";
import type { ILinearisation } from "./prepare-human-body-fit-fit/ILinearisation";
import { NEAR } from "./prepare-human-body-fit-fit/NEAR";
import {
  exteriorResidual,
} from "./prepare-human-body-fit-fit/exteriorResidual";
import {
  normalizeBalance,
} from "./prepare-human-body-fit-fit/normalizeBalance";
import { trialCoordinate } from "./prepare-human-body-fit-fit/trialCoordinate";
import { prepareHumanBodyFitFloorRows } from "./prepareHumanBodyFitFloorRows";
import { prepareHumanBodyFitMerit } from "./prepareHumanBodyFitMerit";
import { prepareHumanBodyFitRows } from "./prepareHumanBodyFitRows";
import { prepareHumanBodyFitRowsLow } from "./prepareHumanBodyFitRowsLow";
import { prepareSupportDescent } from "./prepareSupportDescent";
import { prepareSupportJacobian } from "./prepareSupportJacobian";
import { prepareSupportTranslation } from "./prepareSupportTranslation";
import { HUMAN_FIT_VARIABLES_BODY } from "./variables/HUMAN_FIT_VARIABLES_BODY";
import { humanFitVariablesUnit } from "./variables/humanFitVariablesUnit";
import { humanFitVariablesWeight } from "./variables/humanFitVariablesWeight";
import { prepareHumanFitVariablesBounds } from "./variables/prepareHumanFitVariablesBounds";
import { prepareHumanFitVariablesVector } from "./variables/prepareHumanFitVariablesVector";

/**
 * The fit and what it misses by.
 * Parameter fixed: The body, the variables solved, whether its deep folds are
 * kept apart and any further pairs of its own segments an action keeps apart.
 * Parameter exterior: Additional exterior contacts, if any.
 * Parameter mode: Allow a feasibility descent for simultaneous hand supports.
 * Returns: The reader, at the rest of the fit, of the fitted posture, its
 * constraint residuals and feasibility, whether the loop converged and how it
 * ended.
 */
export function prepareHumanBodyFitFit(
  fixed: Pick<IAutoMovieMotionHumanBodyFitTypes.IProps, Fixed> & {
    pairs?: readonly IHumanFitPairsPair[];
  },
  exterior?: IHumanBodyFitExterior,
  mode: "nearest" | "support" = "nearest",
): (
  props: Omit<IAutoMovieMotionHumanBodyFitTypes.IProps, Fixed | "exterior" | "bearing"> & { bearing?: readonly HumanFloorBearing[] },
  balancePoints?: (
    bones: IAutoMovieResolvedBones,
  ) => readonly IAutoMovieVector3[],
  opening?: IHumanSupportOpening,
) => IAutoMovieMotionHumanBodyFitTypes.IResult {
  const { body }: typeof fixed = fixed;
  const variables: readonly IAutoMovieMotionHumanJacobian.IVariable[] =
    fixed.variables ?? HUMAN_FIT_VARIABLES_BODY;
  const pairs: IHumanFitPairsPair[] = [
    ...(fixed.self === false ? [] : HumanFitPairs(body)),
    ...(fixed.pairs ?? []),
  ];
  const n: number = variables.length;
  const vector: ReturnType<typeof prepareHumanFitVariablesVector> =
    prepareHumanFitVariablesVector(variables);
  const bounds: ReturnType<typeof prepareHumanFitVariablesBounds> =
    prepareHumanFitVariablesBounds(variables);
  const units: number[] = variables.map(
    (v: IAutoMovieMotionHumanJacobian.IVariable): number =>
      humanFitVariablesUnit(v),
  );
  const index: readonly number[] = Array.from(
    { length: n },
    (_: unknown, i: number): number => i,
  );
  const jacobian: ReturnType<typeof prepareReadHumanJacobian> =
    prepareReadHumanJacobian(body, variables);
  const exteriorRow: ReturnType<typeof prepareHumanFitExteriorRow> | undefined =
    exterior === undefined
      ? undefined
      : prepareHumanFitExteriorRow(
          { units, index },
          jacobian.moves,
          exterior.bones,
          HUMAN_BODY_FIT_MM,
        );
  const low: ReturnType<typeof prepareHumanBodyFitRowsLow> =
    prepareHumanBodyFitRowsLow(units, body.colliders.bones, jacobian.moves);
  const floorRows: ReturnType<typeof prepareHumanBodyFitFloorRows> =
    prepareHumanBodyFitFloorRows(index, low);
  const pairRows: readonly ReturnType<typeof prepareHumanFitPairRow>[] =
    pairs.map((pair: IHumanFitPairsPair) =>
      prepareHumanFitPairRow(
        { units, index },
        jacobian.moves,
        pair,
        HUMAN_BODY_FIT_BAND,
        HUMAN_BODY_FIT_MM,
      ),
    );

  const translate: ReturnType<typeof prepareSupportTranslation> | undefined =
    mode === "support" && exterior === undefined
      ? prepareSupportTranslation(variables)
      : undefined;
  const support: ReturnType<typeof prepareSupportDescent> | undefined =
    mode === "support" && exterior === undefined && n !== 0
      ? prepareSupportDescent(
          units,
          bounds,
          prepareSupportJacobian(n, jacobian, low, pairRows),
        )
      : undefined;

  // The objective's curvature in solved units, the same at every iterate:
  // diagonal, each variable's weight times its unit squared.
  const weights: readonly number[] = variables.map((v): number =>
    humanFitVariablesWeight(v),
  );
  const curvature: Float64Array[] = Array.from(
    { length: n },
    (_: unknown, i: number): Float64Array => {
      const row: Float64Array = new Float64Array(n - i);
      row[0] = weights[i]! * units[i]! ** 2;
      return row;
    },
  );
  function moved(x: Float64Array, s: Float64Array): Float64Array {
    return Float64Array.from(
      x,
      (v: number, i: number): number => v + s[i]! * units[i]!,
    );
  }
  return (
    props: Omit<IAutoMovieMotionHumanBodyFitTypes.IProps, Fixed | "exterior" | "bearing"> & { bearing?: readonly HumanFloorBearing[] },
    balancePoints?: (
      bones: IAutoMovieResolvedBones,
    ) => readonly IAutoMovieVector3[],
    opening?: IHumanSupportOpening,
  ): IAutoMovieMotionHumanBodyFitTypes.IResult => {
    const { posture }: typeof props = props;
    const targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] =
    props.targets ?? [];
    const angles: readonly IAutoMovieMotionHumanFitGoals.IAngle[] =
    props.angles ?? [];
    const bearing: readonly HumanFloorBearing[] = props.bearing ?? [];
    const key: Float64Array = opening?.key ?? vector(posture);

    const balance: IAutoMovieMotionHumanBodyFitTypesBalance | undefined =
    normalizeBalance(props.balance);
  // The merit and the feasibility of an iterate (`HumanBodyFitMerit`).
    // In support mode, align internal stopping and admission to the engine's
    // film refinement bounds (`AutoMovieCoreFilmTolerance.REFINEMENT`,
    // `REFINEMENT_ANGLE`, 1 mm and 0.5 deg) — 5x tighter than SITE (5 mm) and
    // 10x tighter than SITE_ATTITUDE (5 deg) — while keeping `nearest` mode at
    // its historical 0.5 mm precision.
    const supportTolerance: Pick<
      Parameters<typeof prepareHumanBodyFitMerit>[0],
      "tolerance" | "angleTolerance"
    > = mode === "support" && targets.every((t): boolean => t.frame === undefined)
      ? {
          tolerance: AutoMovieCoreFilmTolerance.REFINEMENT,
          angleTolerance:
            (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
        }
      : {};
    // Exclude any self-collision capsule pair whose two capsules belong to an
    // authored self-contact target's `bone` (including its distal toe segment
    // when a foot sole presses against an inner thigh) and `on` segment.
    const hasSelfContact: boolean = targets.some(
      (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean => t.on !== undefined,
    );
    const activePairs: readonly IHumanFitPairsPair[] = hasSelfContact
      ? pairs.filter(
          (pair: IHumanFitPairsPair): boolean =>
            !targets.some((
              t: IAutoMovieMotionHumanBodyFitTypes.ITarget,
            ): boolean => {
              if (t.on === undefined) return false;
              const distal: string | undefined =
                t.bone === "leftFoot"
                  ? "leftToes"
                  : t.bone === "rightFoot"
                    ? "rightToes"
                    : undefined;
              const matchesBone = (seg: IHumanFitPairsPair["a"]): boolean =>
                seg.bone === t.bone ||
                seg.end === t.bone ||
                (distal !== undefined && (seg.bone === distal || seg.end === distal));
              const matchesOn = (seg: IHumanFitPairsPair["a"]): boolean =>
                seg.bone === t.on || seg.end === t.on;
              return (
                (matchesBone(pair.a) && matchesOn(pair.b)) ||
                (matchesBone(pair.b) && matchesOn(pair.a))
              );
            }),
        )
      : pairs;
    const activePairRows: readonly ReturnType<typeof prepareHumanFitPairRow>[] =
      activePairs.length === pairs.length
        ? pairRows
        : activePairs.map(
            (
              pair: IHumanFitPairsPair,
            ): ReturnType<typeof prepareHumanFitPairRow> =>
              pairRows[pairs.indexOf(pair)]!,
          );
    const merit: IHumanBodyFitMeritMerit = opening?.merit ?? prepareHumanBodyFitMerit({
      body,
      posture,
      ...(balance === undefined ? {} : { balance }),
      ...(balancePoints === undefined ? {} : { balancePoints }),
      variables,
      targets,
      angles,
      ...(props.centre === undefined ? {} : { centre: props.centre }),
      bearing,
      pairs: activePairs,
      key,
      price: HUMAN_BODY_FIT_PRICE,
      ...supportTolerance,
    });

    // A support key asks for feasibility at its authored shape. Descend
    // from that shape, never from another repetition that already bears
    // but could erase this key's movement. Preserve the closest-fit solver
    // for explicit costs, coupled goals, balance polygons, unanchored floor
    // stances (which need SQP regularization to stay near the authored pose),
    // and unsuccessful projections.
    const simultaneous: boolean =
      support !== undefined && targets.length > 0 && angles.length === 0 &&
      balance === undefined && balancePoints === undefined && props.centre === undefined &&
      targets.every((t): boolean =>
        t.bound === undefined && t.required === undefined && t.price === undefined,
      );
    const floorSimultaneous: boolean =
      simultaneous &&
      targets.every(
        (t): boolean => t.frame === undefined && (t.axes?.length ?? 3) > 0,
      );
    const initial: IHumanBodyFitMeritEvaluation | undefined =
      simultaneous ? (opening?.stated ?? merit.evaluate(key)) : undefined;
    let admitted: IHumanBodyFitMeritEvaluation | undefined;
    const limits: IAutoMovieMotionHumanQuadraticProgram.IRow[] | undefined =
      initial === undefined ? undefined : bounds(key, Infinity);
    if (initial !== undefined && limits?.every(
      (row: IAutoMovieMotionHumanQuadraticProgram.IRow): boolean => row.l <= 0 && row.u >= 0,
    )) {
      if (merit.holds(initial.misses)) admitted = initial;
      else {
        const translated: Float64Array | undefined = translate?.(
          key,
          targets,
          initial,
        );
        if (translated !== undefined) {
          const moved: IHumanBodyFitMeritEvaluation = merit.evaluate(
            translated,
          );
          if (merit.holds(moved.misses)) admitted = moved;
        }
      }
    }

    // Command-scoped active-DOF narrowing: when no balance/centre/exterior
    // couples every segment, lock variables whose descendants carry no target,
    // no bearing, no close pair, and no low floor witness so Cholesky LM and
    // SQP factorize only the active DOFs.
    let activeMask: Uint8Array | undefined;
    let activeLimits: IAutoMovieMotionHumanQuadraticProgram.IRow[] | undefined = limits;
    if (
      initial !== undefined &&
      admitted === undefined &&
      limits !== undefined &&
      targets.length >= 3 &&
      fixed.variables === undefined &&
      exterior === undefined &&
      balance === undefined &&
      balancePoints === undefined &&
      props.centre === undefined
    ) {
      const demanded: Set<string> = new Set<string>();
      for (const target of targets) {
        demanded.add(target.bone);
        if (target.on !== undefined) demanded.add(target.on);
      }
      for (const segment of body.colliders.segments) {
        const bone = segment.bone;
        if (
          bearing.some((part: HumanFloorBearing): boolean =>
            part instanceof RegExp
              ? part.test(bone)
              : (part as readonly string[]).includes(bone),
          )
        )
          demanded.add(bone);
      }
      const clearanceBand: number = NEAR * 2;
      for (let p: number = 0; p < activePairs.length; ++p) {
        if (initial.gaps[p]!.distance <= clearanceBand) {
          demanded.add(activePairs[p]!.a.bone);
          demanded.add(activePairs[p]!.a.end);
          demanded.add(activePairs[p]!.b.bone);
          demanded.add(activePairs[p]!.b.end);
        }
      }
      for (let c: number = 0; c < initial.r.heights.length; ++c) {
        if (initial.r.heights[c]! <= clearanceBand)
          demanded.add(initial.r.owners[initial.r.of[c]!]!);
      }
      const mask: Uint8Array = new Uint8Array(n);
      let lockedCount: number = 0;
      for (let i: number = 0; i < n; ++i) {
        const movedBones: IAutoMovieMotionHumanJacobian.IMotion["moves"] = jacobian.moves[i]!;
        const active: boolean =
          movedBones === null ||
          movedBones.some((bone: string): boolean => demanded.has(bone));
        mask[i] = active ? 1 : 0;
        if (!active) ++lockedCount;
      }
      if (lockedCount > 0) {
        activeMask = mask;
        activeLimits = limits.map(
          (
            row: IAutoMovieMotionHumanQuadraticProgram.IRow,
            i: number,
          ): IAutoMovieMotionHumanQuadraticProgram.IRow =>
            mask[i] === 1 ? row : { ...row, l: 0, u: 0 },
        );
      }
    }

    const stepRows: ReturnType<typeof prepareHumanBodyFitRows> | undefined =
      admitted !== undefined
        ? undefined
        : prepareHumanBodyFitRows(
            {
              body,
              units,
              index,
              targets,
              angles,
              ...(props.centre === undefined ? {} : { centre: props.centre }),
            },
            jacobian.moves,
            low,
          );

    if (floorSimultaneous && initial !== undefined && admitted === undefined) {
      admitted =
        support?.(merit, key, stepRows, targets, initial, activeLimits);
      if (admitted === undefined && activeMask !== undefined)
        admitted = support?.(merit, key, stepRows, targets, initial, limits);
    }

    let evaluate: (x: Float64Array) => IEvaluation = merit.evaluate;
    if (exterior !== undefined) {
      evaluate = (x: Float64Array): IEvaluation => {
        const current: IHumanBodyFitMeritEvaluation = merit.evaluate(x);
        const gaps: IHumanFitExteriorPair[] = exterior.read(current.r.bones);
        let violation: number = current.violation;
        let greatest: number = current.greatest;
        for (const pair of gaps) {
          const miss: number = humanFitExteriorMiss(pair) * HUMAN_BODY_FIT_MM;
          violation += miss;
          greatest = Math.max(greatest, miss);
        }
        return { ...current, exterior: gaps, violation, greatest };
      };
    }

    const previous: IHumanQuadraticPreparationOwner = {};
    function linearise(
      x: Float64Array,
      e: IEvaluation,
    ): ILinearisation["atPrice"] {
      // SciPy e29dcb65, optimize/_lsq/lsq_linear.py, lsq_linear. Test the
      // unconstrained minimum first. At the preferred pose the pull is
      // zero. Nonnegative penalties cannot improve on zero violation.
      const preferred: boolean =
        n > 0 && e.objective === 0 &&
        x.every((v: number, i: number): boolean => v === key[i]);
      function stationary(
        coefficient: number,
      ): IAutoMovieMotionHumanSequentialConvex.IModel<Float64Array> {
        return {
          solve: (): IAutoMovieMotionHumanSequentialConvex.IStep<Float64Array> => ({
            trial: x,
            merit: coefficient * e.violation,
            failed: false,
          }),
        };
      }
      if (
        preferred && e.violation === 0 &&
        targets.every((t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
          t.required === true || (t.price ?? HUMAN_BODY_FIT_PRICE) >= 0,
        ) &&
        angles.every((a: IAutoMovieMotionHumanFitGoals.IAngle): boolean =>
          (a.price ?? HUMAN_BODY_FIT_PRICE) >= 0,
        ) &&
        (props.centre?.price ?? HUMAN_BODY_FIT_PRICE) >= 0
      )
        return stationary;
      const at: IHumanBodyFitRowsReading = e.r;
      const step: IHumanBodyFitRowsStep = {
        body,
        at,
        motions: jacobian.read(at.written, at.bones).motions,
        units,
        index,
        targets,
        angles,
        ...(props.centre === undefined ? {} : { centre: props.centre }),
        price: HUMAN_BODY_FIT_PRICE,
        touching: e.touching,
      };
      const touching: Set<number> = new Set(e.touching);
      const rowed: number[] = [];
      for (let c: number = 0; c < at.heights.length; ++c) {
        const height: number = at.heights[c]!;
        const bottom: number = at.lows[at.of[c]!]!;
        if (
          (height < 0 ||
            (bottom <= NEAR && height <= bottom + HUMAN_FOOT_BEARING)) &&
          !touching.has(c)
        )
          rowed.push(c);
      }
      const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = [
        ...stepRows!(step),
        ...floorRows(step, rowed),
      ].map(
        (
          r: IHumanBodyFitRowsRead,
        ): IAutoMovieMotionHumanQuadraticProgram.IRow => r.row,
      );

      // Misses holds actual negative gaps for this same ordered pair list.
      activePairRows.forEach((pairRow, k: number): void => {
        if (-e.misses.pairs[k]! <= NEAR)
          rows.push(pairRow(step, e.gaps[k]!).row);
      });
      if (e.exterior !== undefined && exteriorRow !== undefined)
        for (const pair of e.exterior) rows.push(exteriorRow(step, pair));

      // SciPy e29dcb65, optimize/_linprog_util.py, _presolve. A zero row
      // cannot move. A missed soft zero row adds a constant to this model.
      // When all other intervals contain zero, no step can lower its cost.
      // A missed hard row still needs the solver's infeasibility result.
      if (
        preferred &&
        rows.every((row: IAutoMovieMotionHumanQuadraticProgram.IRow): boolean =>
          (row.weight === undefined || row.weight >= 0) &&
          ((row.l <= 0 && row.u >= 0) ||
            (row.weight !== undefined && row.l <= row.u &&
              row.l < Infinity && row.u > -Infinity &&
              row.coef.every((v: number): boolean => v === 0))),
        )
      )
        return stationary;

      // The objective's slope at the iterate, in solved units.
      const q: Float64Array = Float64Array.from(
        weights,
        (weight: number, i: number): number =>
          weight * units[i]! * (x[i]! - key[i]!),
      );
      const trust: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[] =
        bounds(x, Infinity);
      return (
        coefficient: number,
      ): IAutoMovieMotionHumanSequentialConvex.IModel<Float64Array> => {
        // TrajOpt 23335de0, trajopt_sco/src/optimizers.cpp, cntsToCosts.
        // Price the model in the same proportions as the exact merit.
        // A required target stays hard at every penalty.
        const qp: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
          n,
          band: n - 1,
          p: curvature,
          q,
          rows: rows.map(
            (
              row: IAutoMovieMotionHumanQuadraticProgram.IRow,
            ): IAutoMovieMotionHumanQuadraticProgram.IRow =>
              row.weight === undefined
                ? row
                : {
                    ...row,
                    weight: (row.weight / HUMAN_BODY_FIT_PRICE) * coefficient,
                  },
          ),
        };
        // Clarabel.rs b6aa0421, default/data_updating.rs, update_A.
        // Only the copied preparation crosses models. Admission compares
        // sparsity and numeric data before sharing either. Keep warm starts
        // and fixed scales local to retries of this trust region.
        let session: IHumanQuadraticInteriorSessionSession = {};
        const interior: ReturnType<typeof prepareHumanQuadraticInteriorBox> =
          prepareHumanQuadraticInteriorBox(qp, trust, previous);
        const value: ReturnType<typeof prepareHumanQuadraticValue> =
          prepareHumanQuadraticValue(qp, 0);
        return {
          solve: (
            box: number,
          ): IAutoMovieMotionHumanSequentialConvex.IStep<Float64Array> => {
            const ended: ReturnType<typeof interior> = interior(bounds(x, box), session);
            session = ended.session ?? session;
            previous.prepared = session.prepared;
            const solved: Float64Array | undefined = ended.state?.x;
            if (solved === undefined)
              return { trial: x, merit: Infinity, failed: true };

            // The quadratic omits the pull's value at the iterate.
            return {
              trial: Float64Array.from(x, (v: number, i: number): number =>
                trialCoordinate(variables[i]!, key[i]!, seed[i]!, v + solved[i]! * units[i]!),
              ),
              merit: e.objective + value(solved),
              failed: false,
            };
          },
        };
      };
    }

    const seed: Float64Array = admitted !== undefined || props.start === undefined ||
      props.start === posture ? key : vector(props.start);
    let linearisation: ILinearisation | undefined;
    const problem: IAutoMovieMotionHumanSequentialConvex.IProblem<
      Float64Array,
      IEvaluation
    > & { admitted?: (e: IEvaluation) => boolean } = {
      closest: (x: Float64Array): Float64Array =>
        moved(
          x,
          Float64Array.from(
            bounds(x, Infinity),
            (row: IAutoMovieMotionHumanQuadraticProgram.IRow): number =>
              Math.min(row.u, Math.max(row.l, 0)),
          ),
        ),
      evaluate,
      // Early-admit in support mode only for floor-plan solves (`frame === undefined`)
      // descending from the authored `posture` (`seed === key`). Keyed-support
      // solves (`frame !== undefined`, e.g. burpee crouch->plank) must keep
      // minimising `||x - key||^2` so palm rotations remain consistent across keys.
      ...(mode === "support" &&
      exterior === undefined &&
      seed === key &&
      targets.every((t): boolean => t.frame === undefined)
        ? { admitted: (e: IEvaluation): boolean => merit.holds(e.misses) }
        : {}),
      convexify: (
        x: Float64Array,
        e: IEvaluation,
        coefficient: number,
      ): IAutoMovieMotionHumanSequentialConvex.IModel<Float64Array> => {
        // Ceres 70d6efc7, include/ceres/evaluation_callback.h,
        // new_evaluation_point. Each accepted step has its own reading.
        // A penalty increase keeps the reading, contacts and Jacobian.
        if (linearisation?.evaluation !== e)
          linearisation = { evaluation: e, atPrice: linearise(x, e) };
        return linearisation.atPrice(coefficient);
      },
    };

    const solved: Pick<IAutoMovieMotionHumanSequentialConvex.IResult<Float64Array, IEvaluation>, "evaluation" | "status"> =
      admitted === undefined
        ? prepareHumanSequentialConvexMinimise(problem, HUMAN_BODY_FIT_SEQUENTIAL_CONVEX)(
            seed,
          )
        : { evaluation: admitted, status: "converged" };
    // If SQP stopped short of film feasibility on a simultaneous support
    // problem, close the residual from the last SQP iterate first (preserving
    // free-limb motion toward `posture`, e.g. bird-dog reach), then from the
    // caller's seed, falling back to finite-difference LM only when analytic
    // normals vanish at intersecting medial axes (e.g., climbs).
    const recovered: IHumanBodyFitMeritEvaluation | undefined =
      simultaneous && !merit.holds(solved.evaluation.misses)
        ? ((solved.evaluation.r.written !== posture
            ? support?.(merit, vector(solved.evaluation.r.written), stepRows, targets, solved.evaluation)
            : undefined) ??
          support?.(merit, seed, stepRows, targets) ??
          support?.(merit, seed, undefined, targets))
        : undefined;
    const r: IHumanBodyFitRowsReading = (recovered ?? solved.evaluation).r;
    let exteriorClear: boolean = true;
    let closest: IHumanFitExteriorPair | undefined;
    const exteriorContacts: IAutoMovieMotionHumanBodyFitTypes.IExteriorContactResidual[] =
    (solved.evaluation.exterior ?? []).flatMap(
      (
        pair: IHumanFitExteriorPair,
      ): IAutoMovieMotionHumanBodyFitTypes.IExteriorContactResidual[] => {
        if (pair.held !== true) return [];
        const { normal, pointA, pointB } = pair.contact;
        return [{ ...exteriorResidual(pair), normal, pointA, pointB }];
      },
    );
    if (solved.evaluation.exterior !== undefined)
    for (const pair of solved.evaluation.exterior) {
      const distance: number = pair.contact.distance;

      if (
        distance < 0 ||
        (pair.held === true &&
          distance > HUMAN_BODY_FIT_REQUIRED_TOLERANCE)
      )
        exteriorClear = false;
      if (
        closest === undefined ||
        pair.contact.distance < closest.contact.distance
      )
        closest = pair;
    }
    const feasible: boolean =
    recovered !== undefined ||
      (exteriorClear &&
      merit.holds(solved.evaluation.misses));
    return {
    posture: r.written,
    ...(bearing.length === 0 ? {} : {
      bearing: r.parts.map((height: number): number | null =>
        height === Infinity ? null : height * HUMAN_BODY_FIT_MM),
    }),
    ...(closest === undefined ? {} : { exterior: exteriorResidual(closest) }),
    ...(exteriorContacts.length === 0 ? {} : { exteriorContacts }),
    residuals: targets.map(
      (
        t: IAutoMovieMotionHumanBodyFitTypes.ITarget,
        k: number,
      ): IAutoMovieMotionHumanBodyFitTypes.IResidual =>
        prepareHumanFitTargetsResidual(t, k)(r),
    ),
    angles: angles.map(
      (target: IAutoMovieMotionHumanFitGoals.IAngle, k: number): number => {
        const [lo, hi]: readonly [number, number] =
          humanFitGoalsBounds(target);
        return (
          (Math.max(0, lo - r.angles[k]!, r.angles[k]! - hi) * 180) / Math.PI
        );
      },
    ),
    centre:
      props.centre === undefined
        ? 0
        : Math.hypot(
            ...humanFitGoalsDirections(props.centre).map(
              (axis: IAutoMovieVector3): number =>
                (r.centre!.x - props.centre!.point.x) * axis.x +
                (r.centre!.y - props.centre!.point.y) * axis.y +
                (r.centre!.z - props.centre!.point.z) * axis.z,
            ),
          ) * HUMAN_BODY_FIT_MM,
    balance:
      Math.max(
        0,
        ...(r.balance?.inside ?? []).map((d: number): number => -d),
      ) * HUMAN_BODY_FIT_MM,
    feasible,
    converged: recovered === undefined && solved.status === "converged" && feasible,
    reason: solved.status,
  };
  };
}
