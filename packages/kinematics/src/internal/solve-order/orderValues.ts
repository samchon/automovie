import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";
import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry, IAutoMovieResolvedReads, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsValueOrder } from "../../services/AutoMovieKinematicsValueOrder";
import { sayAddress } from "../moment-times/sayAddress";
import { sayMoment } from "../moment-times/sayMoment";
import { timesFinding } from "../path-timing/timesFinding";
import type { IKeptUse } from "./IKeptUse";
import { heldFrames } from "./heldFrames";
import { listKeptUses } from "./listKeptUses";
import { orderRings } from "./orderRings";

/** Name of the service as it is registered. */
const PRODUCER: string = "AutoMovieKinematicsValueOrder.order";

/** Order the moments from which values are kept, so that each stands behind those that it needs. */
export function orderValues(props: AutoMovieKinematicsValueOrder.IProps): IAutoMovieStagingResult<readonly AutoMovieKinematicsValueOrder.IStep[]> {
  const { staging, schedule: { seconds }, reads } = props;
  const uses: readonly IKeptUse[] = listKeptUses(props);
  const groups: Map<string, IKeptUse[]> = new Map<string, IKeptUse[]>();
  for (const use of uses) {
    const key: string = `${use.moment}:${use.statements.join()}`;
    groups.set(key, [...(groups.get(key) ?? []), use]);
  }
  const steps: readonly (readonly IKeptUse[])[] = Array.from(groups.values()).sort(([a], [b]): number =>
    seconds[a!.moment]! - seconds[b!.moment]! || a!.moment - b!.moment || a!.statement - b!.statement || a!.value - b!.value);
  const needs: readonly (readonly number[])[] = steps.map((step): readonly number[] => steps.flatMap((other, index: number): readonly number[] =>
    (other.some((use): boolean => isNeeded(use, step)) ? [index] : [])));
  const plan = Dependency.prepare(needs);
  if (plan.success === false) return { success: false, value: null, errors: plan.errors.map(({ witness }) => ring(witness.slice(1).map((step: number) => steps[step]!))) };
  return {
    success: true,
    value: orderRings(needs).map(({ members }): AutoMovieKinematicsValueOrder.IStep => {
      const step: readonly IKeptUse[] = steps[members[0]!]!;
      const { moment, statements }: IKeptUse = step[0]!;
      return { moment, statements: Int32Array.from(statements), for: step.map(({ statement, value }) => ({ statement, value })) };
    }),
  };

  function valueOf({ statement, value }: IKeptUse): IAutoMovieResolvedReads.IValue {
    return reads.statements[statement]!.values[value]!;
  }

  /** Whether a value has to be known before a step can be computed. */
  function isNeeded(use: IKeptUse, step: readonly IKeptUse[]): boolean {
    const { of } = valueOf(use);
    const { moment, statements } = step[0]!;
    // At its own moment a direction has the value that it has, and asks for nothing.
    if (statements.includes(use.statement) && (of.type === "frame" || seconds[use.moment] !== seconds[moment])) return true;
    return of.type === "frame" && step.some((other): boolean => {
      const { of: outer } = valueOf(other);
      if (other.statement !== use.statement || outer.type !== "frame" || outer.frame !== of.frame || other.moment === use.moment) return false;
      return heldFrames(staging.statements[other.statement]!.frames[outer.frame]!, other.moment).some((frame): boolean => heldFrames(frame, use.moment).length > 0);
    });
  }

  function ring(members: readonly (readonly IKeptUse[])[]): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
    const kept: readonly string[] = members.flat().map(({ statement, moment }): string =>
      `${sayAddress(staging.statements[statement]!.address)} keeps a value from ${sayMoment(staging.moments, moment)}`);
    return timesFinding(PRODUCER, {
      kind: "conflict", value: kept.length, expected: "Values of which one can be found first",
      reason: `Each of these needs another one before it can be found: ${Array.from(new Set<string>(kept)).join("; ")}.`,
      fix: "Keep one of them from an earlier moment, or name the moving frame itself in place of the kept one.",
    });
  }
}
