import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedReads,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsValueOrder } from "../../services/AutoMovieKinematicsValueOrder";
import { sayAddress } from "../moment-times/sayAddress";
import { sayMoment } from "../moment-times/sayMoment";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IKeptUse } from "./IKeptUse";
import { heldFrames } from "./heldFrames";
import { listKeptUses } from "./listKeptUses";
import { orderRings } from "./orderRings";

/**
 * Order the moments from which values are kept, so that each stands behind those that it needs.
 *
 * Where values need each other in a ring, one statement of it does not count while a value is
 * found: the one that stands last in the text. The numbers of the statements follow the text.
 * Each such cut takes a statement away, so the search for rings ends.
 */
export function orderValues(
  props: AutoMovieKinematicsValueOrder.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsValueOrder.IStep[], readonly AutoMovieKinematicsValueOrder.IStep[]> {
  const { staging, schedule: { seconds }, reads } = props;
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  /** Statements that do not wait for what they keep inside of another kept frame. */
  const loose: Set<number> = new Set<number>();
  let uses: Step = listKeptUses(props);
  const nested = new Map<number, Map<number, Set<number>>>();
  const byStatement = new Map<number, IKeptUse[]>();
  for (const use of uses) {
    const row = byStatement.get(use.statement);
    if (row) row.push(use);
    else byStatement.set(use.statement, [use]);
  }
  for (const [statement, row] of byStatement) {
    if (row.length < 2) continue;
    for (const outer of row)
      for (const inner of row) {
        if (!liesIn(inner, outer)) continue;
        let values = nested.get(statement);
        if (!values) nested.set(statement, values = new Map());
        let contained = values.get(outer.value);
        if (!contained) values.set(outer.value, contained = new Set());
        contained.add(inner.value);
      }
  }
  let steps = groupUses(uses);
  for (;;) {
    const owners = new Map<number, { index: number; use: IKeptUse }[]>();
    steps.forEach((step, index) => {
      for (const use of step) {
        const row = owners.get(use.statement);
        if (row) row.push({ index, use });
        else owners.set(use.statement, [{ index, use }]);
      }
    });
    const needs = steps.map((step) => {
      const indices = new Set<number>();
      const first = step[0]!;
      for (const statement of first.statements)
        for (const { index, use } of owners.get(statement) ?? [])
          if (valueOf(use).of.type === "frame" || seconds[use.moment] !== seconds[first.moment])
            indices.add(index);
      for (const outer of step) {
        const inside = nested.get(outer.statement)?.get(outer.value);
        if (!inside || loose.has(outer.statement)) continue;
        for (const { index, use } of owners.get(outer.statement)!)
          if (inside.has(use.value)) indices.add(index);
      }
      return [...indices].sort((a, b) => a - b);
    });
    const plan = AutoMovieGeometryDependency.prepare(needs);
    if (plan.success) {
      const value: readonly AutoMovieKinematicsValueOrder.IStep[] = orderRings(needs).map(
        ({ members }): AutoMovieKinematicsValueOrder.IStep => {
          const step: Step = steps[members[0]!]!;
          const { moment, statements }: IKeptUse = step[0]!;
          return {
            moment,
            statements: Int32Array.from(statements),
            for: step.map(({ statement, value: number }) => ({
              statement,
              value: number,
            })),
          };
        },
      );
      return errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors };
    }
    const without: Map<IKeptUse, number> = new Map<IKeptUse, number>();
    for (const { witness } of plan.errors) {
      const membersOfRing = new Set<number>(witness);
      const ring = [...membersOfRing];
      const members: readonly Step[] = ring.map((step): Step => steps[step]!);
      const pairs = ring.flatMap((step) =>
        needs[step]!.filter((need) => membersOfRing.has(need)).flatMap((need) =>
          steps[need]!.filter((use): boolean => counts(use, steps[step]!)).map(
            ({ statement }) => ({ step: steps[step]!, statement }),
          ),
        ),
      );
      if (pairs.length === 0) {
        const last: number = Math.max(
          ...members.flat().map(({ statement }): number => statement),
        );
        loose.add(last);
        errors.push(
          ringFinding(
            members,
            `${sayStatement(last)} is read without waiting for what it keeps inside of another kept frame.`,
          ),
        );
        continue;
      }
      const last: number = Math.max(
        ...pairs.map(({ statement }): number => statement),
      );
      const cut: readonly Step[] = Array.from(
        new Set(
          pairs.filter(({ statement }): boolean => statement === last).map(
            ({ step }): Step => step,
          ),
        ),
      );
      for (const use of cut.flat()) without.set(use, last);
      const moments: readonly string[] = Array.from(
        new Set(
          cut.map(([use]): string => sayMoment(staging.moments, use!.moment)),
        ),
      );
      errors.push(
        ringFinding(
          members,
          `${sayStatement(last)} stands last and does not count while the value from ${moments.join(" and ")} is found.`,
        ),
      );
    }
    if (without.size === 0) continue;
    uses =
      uses.map((use): IKeptUse => (without.has(use) ? { ...use, statements: use.statements.filter((
      one,
    ): boolean => one !== without.get(use)) } : use));
    steps = groupUses(uses);
  }

  /**
   * Put values of one moment that the same statements decide together, the earlier moment first.
   *
   * One that has to wait for another value of its own frame stands alone, or two such frames
   * would wait for each other without a reason.
   */
  function groupUses(all: Step): readonly Step[] {
    const groups: Map<string, IKeptUse[]> = new Map<string, IKeptUse[]>();
    for (const use of all) {
      const isAlone = nested.get(use.statement)?.has(use.value);
      const key: string = `${use.moment}:${use.statements.join()}${isAlone ? `:${use.statement}:${use.value}` : ""}`;
      const group = groups.get(key);
      if (group) group.push(use);
      else groups.set(key, [use]);
    }
    return Array.from(groups.values()).sort(([a], [b]): number =>
      seconds[a!.moment]! - seconds[b!.moment]! || a!.moment - b!.moment || a!.statement - b!.statement || a!.value - b!.value);
  }

  function valueOf(
    { statement, value }: IKeptUse,
  ): IAutoMovieResolvedReads.IValue {
    return reads.statements[statement]!.values[value]!;
  }

  /** Whether the statement that keeps a value counts in a step, so that the value has to be known before. */
  function counts(use: IKeptUse, step: Step): boolean {
    const { moment, statements } = step[0]!;
    // At its own moment a direction has the value that it has, and asks for nothing.
    return statements.includes(use.statement) &&
      (valueOf(use).of.type === "frame" ||
      seconds[use.moment] !== seconds[moment]);
  }

  /** Whether a kept frame lies inside of another one that is kept from another moment. */
  function liesIn(use: IKeptUse, outer: IKeptUse): boolean {
    const [{ of }, { of: around }] = [valueOf(use), valueOf(outer)];
    if (
      outer.statement !== use.statement ||
      of.type !== "frame" ||
      around.type !== "frame" ||
      around.frame !== of.frame ||
      outer.moment === use.moment
    )
      return false;
    return heldFrames(staging.statements[outer.statement]!.frames[around.frame]!, outer.moment).some(
      (frame): boolean => heldFrames(frame, use.moment).length > 0,
    );
  }

  function sayStatement(statement: number): string {
    return sayAddress(staging.statements[statement]!.address);
  }

  function ringFinding(
    members: readonly Step[],
    done: string,
  ): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
    const kept: readonly string[] = Array.from(new Set<string>(members.flat().map((
      { statement, moment },
    ): string =>
      `${sayStatement(statement)} keeps a value from ${sayMoment(staging.moments, moment)}`)));
    return stagedFinding(PRODUCER, {
      kind: "conflict",
      value: kept.length,
      expected: "Values of which one can be found first",
      reason: `Each of these needs another one before it can be found: ${kept.join("; ")}. ${done}`,
      fix: "Keep one of them from an earlier moment, or name the moving frame itself in place of the kept one.",
    });
  }
}

/** Name of the service as it is registered. */
const PRODUCER: string = "AutoMovieKinematicsValueOrder.order";

/** Values that are found together. */
type Step = readonly IKeptUse[];
