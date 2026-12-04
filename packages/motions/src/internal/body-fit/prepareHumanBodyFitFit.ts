import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanBodyFitTypesBalance,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMovieMotionHumanSequentialConvex,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import { HUMAN_BODY_FIT_PRICE } from "./HUMAN_BODY_FIT_PRICE";
import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "./HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
import { HUMAN_FIT_VARIABLES_BODY } from "../../posture/internal/HUMAN_FIT_VARIABLES_BODY";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "../sequential-convex/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";
import type { HumanFitExteriorReader } from "../../posture/internal/HumanFitExteriorReader";
import { HumanFitPairs } from "../../posture/internal/HumanFitPairs";
import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";
import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";
import type { IHumanFitExteriorPair } from "../../posture/internal/IHumanFitExteriorPair";
import type { IHumanFitPairsPair } from "../../posture/internal/IHumanFitPairsPair";
import type { IHumanQuadraticInteriorSessionSession } from "../quadratic/IHumanQuadraticInteriorSessionSession";
import { humanFitExteriorMiss } from "../../posture/internal/humanFitExteriorMiss";
import { humanFitExteriorPrepare } from "../../posture/internal/humanFitExteriorPrepare";
import { humanFitGoalsBounds } from "../../posture/internal/humanFitGoalsBounds";
import { humanFitGoalsDirections } from "../../posture/internal/humanFitGoalsDirections";
import { humanFitVariablesUnit } from "../../posture/internal/humanFitVariablesUnit";
import { humanFitVariablesWeight } from "../../posture/internal/humanFitVariablesWeight";
import { prepareHumanBodyFitFloorRows } from "./prepareHumanBodyFitFloorRows";
import { prepareHumanBodyFitMerit } from "./prepareHumanBodyFitMerit";
import { prepareHumanBodyFitRows } from "./prepareHumanBodyFitRows";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { prepareHumanFitExteriorRow } from "../../posture/internal/prepareHumanFitExteriorRow";
import { prepareHumanFitPairRow } from "../../posture/internal/prepareHumanFitPairRow";
import { prepareHumanFitTargetsResidual } from "../../posture/internal/prepareHumanFitTargetsResidual";
import { prepareHumanFitVariablesBounds } from "../../posture/internal/prepareHumanFitVariablesBounds";
import { prepareHumanFitVariablesVector } from "../../posture/internal/prepareHumanFitVariablesVector";
import { prepareHumanQuadraticInteriorBox } from "../quadratic/prepareHumanQuadraticInteriorBox";
import { prepareHumanQuadraticValue } from "../quadratic/prepareHumanQuadraticValue";
import { prepareHumanSequentialConvexMinimise } from "../sequential-convex/prepareHumanSequentialConvexMinimise";
import { prepareReadHumanJacobian } from "../../posture/internal/prepareReadHumanJacobian";

/*
 * The fit and what it misses by.
 * Parameter fixed: The body, the variables solved and whether its deep folds are
 * kept apart.
 * Returns: The reader, at the rest of the fit, of the fitted posture, its
 * constraint residuals and feasibility, whether the loop converged and how it
 * ended.
 */
export function prepareHumanBodyFitFit(
  fixed: Pick<IAutoMovieMotionHumanBodyFitTypes.IProps, Fixed>,
): (
  props: Omit<IAutoMovieMotionHumanBodyFitTypes.IProps, Fixed>,
  balancePoints?: (bones: IAutoMovieResolvedBones) => readonly IAutoMovieVector3[],
) => IAutoMovieMotionHumanBodyFitTypes.IResult {
  const { body }: typeof fixed = fixed;
  const variables: readonly IAutoMovieMotionHumanJacobian.IVariable[] =
    fixed.variables ?? HUMAN_FIT_VARIABLES_BODY;
  const pairs: IHumanFitPairsPair[] =
    fixed.self === false ? [] : HumanFitPairs(body);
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
  const floorRows: ReturnType<typeof prepareHumanBodyFitFloorRows> =
    prepareHumanBodyFitFloorRows({ units, index });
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
    props: Omit<IAutoMovieMotionHumanBodyFitTypes.IProps, Fixed>,
    balancePoints?: (bones: IAutoMovieResolvedBones) => readonly IAutoMovieVector3[],
  ): IAutoMovieMotionHumanBodyFitTypes.IResult => {
    const { posture }: typeof props = props;
    const targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] =
    props.targets ?? [];
    const angles: readonly IAutoMovieMotionHumanFitGoals.IAngle[] =
    props.angles ?? [];
    const bearing: readonly RegExp[] = props.bearing ?? [];
    const key: Float64Array = vector(posture);

    const balance: IAutoMovieMotionHumanBodyFitTypesBalance | undefined =
    normalizeBalance(props.balance);
  // The merit and the feasibility of an iterate (`HumanBodyFitMerit`).
    const merit: IHumanBodyFitMeritMerit = prepareHumanBodyFitMerit({
      body,
      posture,
      ...(balance === undefined ? {} : { balance }),
      ...(balancePoints === undefined ? {} : { balancePoints }),
      variables,
      targets,
      angles,
      ...(props.centre === undefined ? {} : { centre: props.centre }),
      bearing,
      pairs,
      key,
      price: HUMAN_BODY_FIT_PRICE,
    });

    const stepRows: ReturnType<typeof prepareHumanBodyFitRows> =
    prepareHumanBodyFitRows(
      {
        body,
        units,
        index,
        targets,
        angles,
        ...(props.centre === undefined ? {} : { centre: props.centre }),
      },
      jacobian.moves,
    );

    let evaluate: (x: Float64Array) => IEvaluation = merit.evaluate;
    let exteriorRow: ReturnType<typeof prepareHumanFitExteriorRow> | undefined;
    const exterior: IAutoMovieMotionHumanBodyFitTypes.IExterior | undefined =
    props.exterior;
    if (
    exterior !== undefined &&
    ((exterior.bones.length > 0 && exterior.obstacles.length > 0) ||
      (exterior.contacts?.length ?? 0) > 0)
  ) {
      const place: ( bones: IAutoMovieResolvedBones, ) => IHumanColliderPlacementPlaced[] =
      prepareHumanCollidersPlaced(body, exterior.bones);
      const segments = body.colliders.segments.filter(
      ({ bone }): boolean =>
        exterior.bones.some((asked): boolean => asked === bone) &&
        readHumanBone(body, bone as AutoMovieHumanoidBone) !== undefined,
    );
      const moving: readonly Pick<
      IAutoMovieMotionHumanColliders.IPlaced,
      "bone" | "shapes"
    >[] = segments.map(
      ({
        bone,
        shapes,
      }): Pick<IAutoMovieMotionHumanColliders.IPlaced, "bone" | "shapes"> => ({
        bone: bone as AutoMovieHumanoidBone,
        shapes,
      }),
    );
      exteriorRow = prepareHumanFitExteriorRow(
      { units, index },
      jacobian.moves,
      moving.map(({ bone }) => bone),
      HUMAN_BODY_FIT_MM,
    );
      const read: HumanFitExteriorReader = humanFitExteriorPrepare(
      exterior.obstacles,
      NEAR,
      exterior.contacts,
      exterior.clearanceBones === undefined
        ? undefined
        : {
            bones: exterior.clearanceBones,
            distance: HUMAN_BODY_FIT_REQUIRED_TOLERANCE,
          },
    )(moving);
      evaluate = (x: Float64Array): IEvaluation => {
        const current: IHumanBodyFitMeritEvaluation = merit.evaluate(x);
        const gaps: IHumanFitExteriorPair[] = read(place(current.r.bones));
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

    const problem: IAutoMovieMotionHumanSequentialConvex.IProblem<
    Float64Array,
    IEvaluation
  > = {
    // getClosestFeasiblePoint: each variable brought into its range by the
    // least step its range rows allow from it.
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
    convexify: (
      x: Float64Array,
      e: IEvaluation,
      coefficient: number,
    ): IAutoMovieMotionHumanSequentialConvex.IModel<Float64Array> => {
      const at: IHumanBodyFitRowsReading = e.r;

      // The interior-point solves of one linearisation share a session: its
      // scales, its scratch, and its last converged point as the start of the
      // next program of the same rows (a smaller box). A new linearisation has
      // other rows and is scaled on its own.
      let session: IHumanQuadraticInteriorSessionSession = {};
      const step: IHumanBodyFitRowsStep = {
        body,
        at,
        motions: jacobian.read(at.written, at.bones).motions,
        units,
        index,
        targets,
        angles,
        ...(props.centre === undefined ? {} : { centre: props.centre }),
        price: coefficient,
        touching: e.touching,
      };
      const near: boolean[] = at.heights.map((h: number, c: number): boolean => {
        const low: number = at.lows[at.of[c]!]!;
        return h < 0 || (low <= NEAR && h <= low + HUMAN_FOOT_BEARING);
      });
      for (const c of e.touching) near[c] = false;
      const rowed: number[] = near.flatMap(
        (floored: boolean, c: number): number[] => (floored ? [c] : []),
      );
      const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = [
        ...stepRows(step),
        ...floorRows(step, rowed),
      ].map(
        (
          r: IHumanBodyFitRowsRead,
        ): IAutoMovieMotionHumanQuadraticProgram.IRow => r.row,
      );

      // Misses holds actual negative gaps for this same ordered pair list.
      pairRows.forEach((pairRow, k: number): void => {
        if (-e.misses.pairs[k]! <= NEAR)
          rows.push(pairRow(step, e.gaps[k]!).row);
      });
      if (e.exterior !== undefined && exteriorRow !== undefined)
        for (const pair of e.exterior) rows.push(exteriorRow(step, pair));

      // The objective's slope at the iterate, in solved units.
      const q: Float64Array = Float64Array.from(
        weights,
        (weight: number, i: number): number =>
          weight * units[i]! * (x[i]! - key[i]!),
      );
      const qp: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
        n,
        band: n - 1,
        p: curvature,
        q,
        rows,
      };
      const interior = prepareHumanQuadraticInteriorBox(qp, bounds(x, Infinity));
      const value = prepareHumanQuadraticValue(qp, 0);
      return {
        solve: (
          box: number,
        ): IAutoMovieMotionHumanSequentialConvex.IStep<Float64Array> => {
          // setTrustBoxConstraints: the box intersected with the ranges.
          const ended: ReturnType<typeof interior> = interior(bounds(x, box), session);
          session = ended.session ?? session;
          const solved: Float64Array | undefined = ended.state?.x;
          if (solved === undefined)
            return { trial: x, merit: Infinity, failed: true };

          // The model merit: the pull's quadratic about the iterate and the
          // priced linearised rows at the solution, plus the pull's value at
          // the iterate, the constant the model omits.
          return {
            trial: moved(x, solved),
            merit:
              e.objective + value(solved),
            failed: false,
          };
        },
      };
    },
  };

    const solved: IAutoMovieMotionHumanSequentialConvex.IResult<
    Float64Array,
    IEvaluation
  > = prepareHumanSequentialConvexMinimise(
    problem,
    HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
  )(vector(props.start ?? posture));
    const r: IHumanBodyFitRowsReading = solved.evaluation.r;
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
    exteriorClear && merit.holds(solved.evaluation.misses);
    return {
    posture: r.written,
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
    converged: solved.status === "converged" && feasible,
    reason: solved.status,
  };
  };
}

/*
 * A collider or a pair farther than this beyond contact is left out of a
 * step's rows, metres: trajopt's contact distance, the largest safety
 * distance plus 0.04 m (`problem_description.cpp` line 549 at commit
 * 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c, BSD-2-Clause; Schulman et al.
 * 2014, section IV-A, `d_check > d_safe`), these rows' safety distance being
 * contact itself.
 */
const NEAR: number = 0.04;

/*
 * An iterate's reading for the loop (`HumanBodyFitMerit`).
 */
type IEvaluation = IHumanBodyFitMeritEvaluation & {
  /*
   * The active signed exterior gaps of this same pose.
   */
  exterior?: readonly IHumanFitExteriorPair[];
};

/*
 * What every fit of one body's variables shares.
 */
type Fixed = "body" | "variables" | "self";

// Admit older boolean and untagged bearing selections at the fit boundary.
function normalizeBalance(
  balance: IAutoMovieMotionHumanBodyFitTypes.BalanceInput | undefined,
): IAutoMovieMotionHumanBodyFitTypesBalance | undefined {
  if (balance === undefined || balance === false) return undefined;
  if (balance === true) return { type: "feet" };
  if (balance.type === undefined)
    return { type: "parts", parts: balance.parts };
  return balance;
}

/*
 * Report a signed pair from the fit's already evaluated final pose.
 */
function exteriorResidual(
  pair: IHumanFitExteriorPair,
): IAutoMovieMotionHumanBodyFitTypes.IExteriorResidual {
  return {
    separation: pair.contact.distance,
    bone: pair.bone,
    subject: pair.subject,
    part: pair.part,
  };
}
