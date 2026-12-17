import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import type { IMotionViolation } from "../terms/IMotionViolation";
import type { IHumanSequentialConvexConstraint } from "./IHumanSequentialConvexConstraint";
import type { IHumanSequentialConvexCost } from "./IHumanSequentialConvexCost";
import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import type { IMotionGroupMember } from "./IMotionGroupMember";
import type { IMotionGroupSolution } from "./IMotionGroupSolution";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import { MOTION_CLEARANCE_COEFFICIENT } from "./MOTION_CLEARANCE_COEFFICIENT";
import { MOTION_GROUP_PARAMETERS } from "./MOTION_GROUP_PARAMETERS";
import { createHumanSequentialConvexProblem } from "./createHumanSequentialConvexProblem";
import { createMotionGroupLayout } from "./createMotionGroupLayout";
import type { IMotionGroupLayout } from "./createMotionGroupLayout";
import { hatchGroupClear } from "./hatchGroupClear";
import { hatchGroupDifferences } from "./hatchGroupDifferences";
import { hatchGroupPoints } from "./hatchGroupPoints";
import { hatchGroupPose } from "./hatchGroupPose";
import { prepareHumanSequentialConvexMinimise } from "./prepareHumanSequentialConvexMinimise";

/**
 * Solve bodies and props whose terms share joints as one problem.
 *
 * The variables are every member's values at every free step, and each term
 * becomes the costs or constraints its `TermInfo::hatch` makes
 * (`ConstructProblem`, tesseract-robotics/trajopt 23335de0,
 * `trajopt/src/problem_description.cpp`).
 *
 * The solve states nothing about the motion between two steps. A proof over the
 * whole interval follows it.
 *
 * @param props The members, their start at each step and the terms.
 * @returns The values it stopped at and the constraints they leave unmet.
 */
export function solveMotionGroup(props: IProps): IMotionGroupSolution {
  const { members, start, terms, fixed = [], seconds = 1 }: IProps = props;
  const layout: IMotionGroupLayout = createMotionGroupLayout(
    members,
    start,
    fixed,
  );
  const costs: IHumanSequentialConvexCost[] = [];
  // A range over several variables is a constraint of its own function, linearised
  // by forward differences (`UserDefinedTermInfo::hatch`).
  const constraints: IStated[] = layout.free.flatMap(
    (step: number): IStated[] =>
      members.flatMap(
        ({ ranges = [] }: IMotionGroupMember, member: number): IStated[] =>
          ranges.map(
            ({
              path,
              reads,
              overshoot,
            }: IMotionGroupMember.IRange): IStated => ({
              path,
              unit: 1,
              constraint: {
                equality: false,
                g: (x: readonly number[]): readonly number[] => [
                  overshoot(layout.read(x, step, member)),
                ],
                variables: reads.map(
                  (variable: number): number =>
                    layout.at(step, member, variable)!,
                ),
              },
            }),
          ),
      ),
  );
  for (const term of terms)
    switch (term.type) {
      case "pose":
        for (const step of within(layout, term)) {
          const hatched: ReturnType<typeof hatchGroupPose> = hatchGroupPose(
            term,
            step,
            layout,
          );
          if (term.role === "cost") costs.push({ type: "squared", ...hatched });
          else
            constraints.push({
              path: term.path,
              unit: 1,
              constraint: { equality: true, ...hatched },
            });
        }
        break;
      case "clear":
        for (const step of within(layout, term))
          constraints.push({
            path: term.path,
            unit: MOTION_CLEARANCE_COEFFICIENT,
            constraint: hatchGroupClear(term, step, layout),
          });
        break;
      case "points":
        for (const step of within(layout, term)) {
          const hatched: ReturnType<typeof hatchGroupPoints> = hatchGroupPoints(
            term,
            step,
            layout,
          );
          if (term.role === "cost")
            costs.push({
              type: "squared",
              weights: term.rows.flatMap((): number[] => [
                term.weight,
                term.weight,
                term.weight,
              ]),
              ...hatched,
            });
          else
            constraints.push({
              path: term.path,
              unit: 1,
              constraint: { equality: true, ...hatched },
            });
        }
        break;
      case "prefer": {
        const rowsOf: RowsOf = hatchGroupDifferences(term, layout, seconds);
        const weights: number[] = [];
        const rows: ReadRow[] = [];
        for (const { variable, target, weight } of term.targets)
          for (const row of rowsOf(variable, target, 1)) {
            rows.push(row);
            weights.push(weight);
          }
        costs.push({ type: "squared", weights, ...gather(rows) });
        break;
      }
      case "bound": {
        const rowsOf: RowsOf = hatchGroupDifferences(term, layout, seconds);
        const equal: ReadRow[] = [];
        const ranged: ReadRow[] = [];
        for (const { variable, lower, upper } of term.bounds) {
          if (lower === upper) {
            equal.push(...rowsOf(variable, lower, 1));
            continue;
          }
          if (upper !== Infinity) ranged.push(...rowsOf(variable, upper, 1));
          if (lower !== -Infinity) ranged.push(...rowsOf(variable, lower, -1));
        }
        for (const [equality, rows] of [
          [true, equal],
          [false, ranged],
        ] as const)
          if (rows.length !== 0)
            constraints.push({
              path: term.path,
              unit: 1,
              constraint: { equality, ...gather(rows) },
            });
      }
    }

  const solved: IAutoMovieMotionHumanSequentialConvex.IResult<
    readonly number[],
    IAutoMovieMotionHumanSequentialConvex.IEvaluation
  > = prepareHumanSequentialConvexMinimise(
    createHumanSequentialConvexProblem({
      costs,
      constraints: constraints.map(
        ({ constraint }: IStated): IHumanSequentialConvexConstraint =>
          constraint,
      ),
      low: layout.free.flatMap((): number[] =>
        members.flatMap(({ low }: IMotionGroupMember): readonly number[] => low),
      ),
      high: layout.free.flatMap((): number[] =>
        members.flatMap(
          ({ high }: IMotionGroupMember): readonly number[] => high,
        ),
      ),
    }),
    MOTION_GROUP_PARAMETERS,
  )(layout.free.flatMap((step: number): number[] => start[step]!.flat()));
  return {
    status: solved.status,
    values: start.map(
      (_: unknown, step: number): readonly (readonly number[])[] =>
        members.map(
          (__: IMotionGroupMember, member: number): readonly number[] =>
            layout.read(solved.x, step, member),
        ),
    ),
    violations: solved.evaluation.violations.flatMap(
      (violation: number, i: number): IMotionViolation[] =>
        violation < MOTION_GROUP_PARAMETERS.cntTolerance
          ? []
          : [
              {
                path: constraints[i]!.path,
                amount: violation / constraints[i]!.unit,
              },
            ],
    ),
  };
}

/** The free steps a term holds at. */
function within(
  { free }: IMotionGroupLayout,
  { first, last }: IMotionGroupTerm,
): readonly number[] {
  return free.filter((step: number): boolean => first <= step && step <= last);
}

/** Linear rows as a function and its own linearisation. */
function gather(
  rows: readonly ReadRow[],
): Pick<IHumanSequentialConvexConstraint, "g"> &
  Required<Pick<IHumanSequentialConvexConstraint, "linearise">> {
  return {
    g: (x: readonly number[]): readonly number[] =>
      rows.map((row: ReadRow): number => row(x).value),
    linearise: (x: readonly number[]): readonly IHumanSequentialConvexRow[] =>
      rows.map((row: ReadRow): IHumanSequentialConvexRow => row(x)),
  };
}

type RowsOf = ReturnType<typeof hatchGroupDifferences>;

type ReadRow = (x: readonly number[]) => IHumanSequentialConvexRow;

/** A constraint with the address of its term. */
interface IStated {
  readonly path: string;

  /** What its violation is divided by to state it in its own unit. */
  readonly unit: number;

  readonly constraint: IHumanSequentialConvexConstraint;
}

interface IProps {
  /** The bodies and props the solve moves. */
  readonly members: readonly IMotionGroupMember[];

  /** Where the solve starts: each step's values of each member. */
  readonly start: readonly (readonly (readonly number[])[])[];

  /** The costs and constraints. */
  readonly terms: readonly IMotionGroupTerm[];

  /** The steps that keep their start (`fixed_timesteps`); none when absent. */
  readonly fixed?: readonly number[];

  /** The seconds between two steps, which rates are measured by; 1 when absent. */
  readonly seconds?: number;
}
