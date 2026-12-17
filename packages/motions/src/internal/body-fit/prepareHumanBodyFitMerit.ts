import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFloorReading } from "../body-kinematics/prepareHumanFloorReading";
import { prepareHumanFitTargetsMisses } from "../fit-targets/prepareHumanFitTargetsMisses";
import type { IHumanFloorReadingReading } from "../floor-support/IHumanFloorReadingReading";
import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "./HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
import { HUMAN_BODY_FIT_TOLERANCE } from "./HUMAN_BODY_FIT_TOLERANCE";
import type { HumanFloorBearing } from "./HumanFloorBearing";
import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";
import type { IHumanBodyFitMeritMisses } from "./IHumanBodyFitMeritMisses";
import type { IHumanBodyFitMeritProps } from "./IHumanBodyFitMeritProps";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import { prepareHumanFitBalance } from "./balance/prepareHumanFitBalance";
import { humanFitGoalsBounds } from "./goals/humanFitGoalsBounds";
import { humanFitGoalsDirections } from "./goals/humanFitGoalsDirections";
import { prepareHumanFitGoalsRead } from "./goals/prepareHumanFitGoalsRead";
import type { IHumanFitPairsGap } from "./pairs/IHumanFitPairsGap";
import type { IHumanFitPairsPair } from "./pairs/IHumanFitPairsPair";
import { prepareHumanFitPairGap } from "./pairs/prepareHumanFitPairGap";
import type { IAngle } from "./prepare-human-body-fit-merit/IAngle";
import type { ICentre } from "./prepare-human-body-fit-merit/ICentre";
import type { IGoal } from "./prepare-human-body-fit-merit/IGoal";
import type {
  IOfReadBearers,
} from "./prepare-human-body-fit-merit/IOfReadBearers";
import type { IOfSupports } from "./prepare-human-body-fit-merit/IOfSupports";
import type { Of } from "./prepare-human-body-fit-merit/Of";
import { prepareHumanBodyFitLowest } from "./prepareHumanBodyFitLowest";
import { humanFitVariablesWeight } from "./variables/humanFitVariablesWeight";
import { prepareHumanFitVariablesWritten } from "./variables/prepareHumanFitVariablesWritten";

/**
 * The merit of a fit.
 * Parameter props: The fit's resolved inputs.
 * Returns: Its evaluation and its feasibility.
 */
export function prepareHumanBodyFitMerit(
  props: IHumanBodyFitMeritProps,
): IHumanBodyFitMeritMerit {
  const {
    body,
    posture,
    variables,
    targets,
    bearing,
    pairs,
    key,
    price,
  }: Pick<IHumanBodyFitMeritProps, Of> = props;
  const n: number = variables.length;
  const positionTolerance: number = props.tolerance ?? HUMAN_BODY_FIT_TOLERANCE;
  const angleTolerance: number = props.angleTolerance ?? positionTolerance;
  const BAND: number = Math.min(HUMAN_BODY_FIT_BAND, positionTolerance / 2);
  const MM: number = HUMAN_BODY_FIT_MM;

  // The points the named bearing parts bear on at a reading: each of their
  // support candidates within the bearing margin of the part's lowest,
  // with the bone each rides, so the base moves with them in the rows.
  const parts: readonly RegExp[] =
    props.balance?.type === "parts" ? props.balance.parts : [];
  const named: readonly number[] = bearing.flatMap(
    (part: HumanFloorBearing, k: number): number[] =>
      part instanceof RegExp && parts.some((p: RegExp): boolean => p.source === part.source)
        ? [k]
        : [],
  );
  const write: (x: Float64Array) => IAutoMovieMotionHumanPosture =
    prepareHumanFitVariablesWritten(variables, posture);
  const floored: ReturnType<typeof prepareHumanFloorReading> =
    prepareHumanFloorReading(body, bearing, targets);
  const floorAt: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanFloorReadingReading =
    floored.read;
  const lowestAt: ReturnType<typeof prepareHumanBodyFitLowest> =
    prepareHumanBodyFitLowest(floored.members);
  const goalsAt: ReturnType<typeof prepareHumanFitGoalsRead> =
    prepareHumanFitGoalsRead(body, props.angles, props.centre);
  const balanceAt: ReturnType<typeof prepareHumanFitBalance> =
    prepareHumanFitBalance(body);
  const weights: readonly number[] = variables.map((v): number =>
    humanFitVariablesWeight(v),
  );
  const goals: readonly IGoal[] = targets.map(
    (
      target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
      k: number,
    ): IGoal => ({
      misses: prepareHumanFitTargetsMisses(target, k),
      required: target.required === true,
      bounded: target.bound !== undefined,
      pointCount: target.bound !== undefined ? 1 : (target.axes?.length ?? 3),
      weight: target.required === true ? 1 : (target.price ?? price) / price,
      tolerance:
        target.required === true
          ? HUMAN_BODY_FIT_REQUIRED_TOLERANCE
          : positionTolerance,
      angleTolerance:
        target.required === true
          ? HUMAN_BODY_FIT_REQUIRED_TOLERANCE
          : angleTolerance,
    }),
  );
  const angles: readonly IAngle[] = props.angles.map(
    (target: IAutoMovieMotionHumanFitGoals.IAngle): IAngle => {
      const [low, high]: readonly [number, number] =
        humanFitGoalsBounds(target);
      return { low, high, weight: (target.price ?? price) / price };
    },
  );
  const centre: ICentre | undefined =
    props.centre === undefined
      ? undefined
      : {
          point: props.centre.point,
          axes: humanFitGoalsDirections(props.centre),
        };
  const centreWeight: number = (props.centre?.price ?? price) / price;
  const gapsAt: readonly ReturnType<typeof prepareHumanFitPairGap>[] =
    pairs.map((pair: IHumanFitPairsPair) => prepareHumanFitPairGap(pair));
  function supports(r: IHumanFloorReadingReading): IOfSupports {
    const out: IAutoMovieVector3[] = [];
    const owners: AutoMovieHumanoidBone[] = [];
    for (const k of named) {
      // The part's shapes and the candidates' both rise, so one walk meets
      // them.
      const mine: readonly number[] = r.members[k] ?? [];
      let next: number = 0;
      r.heights.forEach((h: number, c: number): void => {
        const shape: number = r.of[c]!;
        while (next < mine.length && mine[next]! < shape) ++next;
        if (mine[next] === shape && h <= r.parts[k]! + HUMAN_FOOT_BEARING) {
          out.push(r.spots[c]!);
          owners.push(r.owners[shape]!);
        }
      });
    }
    return { points: out, owners };
  }
  function read(x: Float64Array): IHumanBodyFitRowsReading {
    const written: IAutoMovieMotionHumanPosture = write(x);
    const r: IHumanFloorReadingReading = floorAt(written);
    const measured: IHumanBodyFitRowsReading = {
      ...r,
      ...goalsAt(r.bones),
      written,
    };
    if (props.balancePoints !== undefined)
      return {
        ...measured,
        balance: balanceAt(
          r.bones,
          props.balancePoints(r.bones),
          measured.centre,
        ),
      };
    if (props.balance === undefined) return measured;
    if (props.balance.type === "feet")
      return {
        ...measured,
        balance: balanceAt(r.bones, undefined, measured.centre),
      };
    const bearers: IOfReadBearers = supports(r);
    return {
      ...measured,
      balance: balanceAt(
        r.bones,
        bearers.points,
        measured.centre,
        bearers.owners,
      ),
    };
  }
  function beyond(miss: number): number {
    return Math.max(0, miss - BAND);
  }

  // What a reading misses by, row by row: the merit's and the feasibility's
  // one reading of the rows the model linearises.
  function misses(
    r: IHumanBodyFitRowsReading,
    lowest: readonly number[],
    gaps: readonly IHumanFitPairsGap[],
  ): IHumanBodyFitMeritMisses {
    const off: IAutoMovieVector3 | undefined =
      centre === undefined
        ? undefined
        : AutoMovieCoreVector3.subtract(r.centre!, centre.point);
    const floor: number[] = r.heights.map((h: number): number => -h);
    for (const c of lowest) floor[c] = Math.abs(r.heights[c]!);
    return {
      floor,
      balance: (r.balance?.inside ?? []).map((d: number): number => -d),
      goals: goals.map((goal: IGoal): number[] => goal.misses(r)),
      angles: angles.map(
        ({ low, high }: IAngle, k: number): number =>
          r.angles[k]! - Math.min(high, Math.max(low, r.angles[k]!)),
      ),
      centre:
        centre === undefined
          ? []
          : centre.axes.map((axis: IAutoMovieVector3): number =>
              AutoMovieCoreVector3.dot(off!, axis),
            ),
      pairs: gaps.map((gap: IHumanFitPairsGap): number => -gap.distance),
    };
  }

  /**
   * The one-sided feasibility predicate, shared across position/clearance rows.
   */
  function inside(d: number): boolean {
    return d <= positionTolerance;
  }

  /**
   * The two-sided feasibility predicate for position rows.
   */
  function close(d: number): boolean {
    return Math.abs(d) <= positionTolerance;
  }

  /**
   * The two-sided feasibility predicate for angular rows.
   */
  function closeAngle(d: number): boolean {
    return Math.abs(d) <= angleTolerance;
  }

  /**
   * Visit array iterators in order, preserving the original spread's treatment
   * of sparse holes.
   */
  function all(
    values: readonly number[],
    test: (d: number) => boolean,
  ): boolean {
    for (const value of values) if (!test(value)) return false;
    return true;
  }
  return {
    supportResidual: (x: Float64Array): number[] => {
      // A derivative probe needs the posed rows, never the objective,
      // feasibility bands or penalty terms of an accepted iterate.
      const r: IHumanFloorReadingReading = floorAt(write(x));
      const residual: number[] = [];
      for (const goal of goals) residual.push(...goal.misses(r));
      for (const gap of gapsAt)
        residual.push(Math.min(0, gap(r.bones).distance));
      // Keep one slot per witness as the lowest bearer changes. A bearer
      // closes either way, while the other shapes only need clearance.
      const offset: number = residual.length;
      for (const height of r.heights) residual.push(Math.min(0, height));
      for (const i of lowestAt(r)) residual[offset + i] = r.heights[i]!;
      return residual;
    },
    evaluate: (x: Float64Array): IHumanBodyFitMeritEvaluation => {
      const r: IHumanBodyFitRowsReading = read(x);
      const touching: number[] = lowestAt(r);
      const gaps: readonly IHumanFitPairsGap[] = gapsAt.map(
        (gap): IHumanFitPairsGap => gap(r.bones),
      );
      const m: IHumanBodyFitMeritMisses = misses(r, touching, gaps);
      let pull: number = 0;
      for (let i: number = 0; i < n; i++)
        pull +=
          0.5 *
          weights[i]! *
          (x[i]! - key[i]!) ** 2;
      // Each row is one of sco's constraints. The balance polygon's sides
      // vary with the pose, so they violate together.
      const terms: readonly number[] = [
        ...m.floor.map(beyond),
        m.balance.reduce((sum: number, d: number): number => sum + beyond(d), 0),
        ...m.pairs.map(beyond),
        ...goals.flatMap(
          ({ bounded, required, weight }: IGoal, k: number): number[] =>
            // A physical maximum distance has no extra numerical radius.
            m.goals[k]!.map(
              (d: number, j: number): number =>
                weight *
                (bounded && j === 0
                  ? Math.max(0, d)
                  : required
                    ? Math.abs(d)
                    : beyond(Math.abs(d))),
            ),
        ),
        // A measured interval is held to its own ends, with no numerical
        // band beyond them (`prepareHumanBodyFitRows`); one value keeps it.
        ...angles.map(({ low, high, weight }: IAngle, k: number): number => {
          const d: number = Math.abs(m.angles[k]!);
          return weight * (high > low ? d : beyond(d));
        }),
        ...m.centre.map(
          (d: number): number => centreWeight * beyond(Math.abs(d)),
        ),
      ];
      const violations: readonly number[] = terms.map(
        (term: number): number => term * MM,
      );
      return {
        objective: pull,
        violations,
        violation: violations.reduce(
          (sum: number, term: number): number => sum + term,
          0,
        ),
        r,
        misses: m,
        touching,
        gaps,
      };
    },
    holds: (m: IHumanBodyFitMeritMisses): boolean =>
      all(m.floor, inside) &&
      all(m.balance, inside) &&
      all(m.pairs, inside) &&
      all(m.angles, closeAngle) &&
      all(m.centre, close) &&
      goals.every((
        { bounded, pointCount, tolerance, angleTolerance: turnTolerance }: IGoal,
        k: number,
      ): boolean =>
        m.goals[k]!.every((d: number, j: number): boolean =>
          bounded && j === 0
            ? d <= 0
            : Math.abs(d) <= (j < pointCount ? tolerance : turnTolerance),
        ),
      ),
  };
}
