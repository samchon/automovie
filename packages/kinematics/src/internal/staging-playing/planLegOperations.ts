import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingDemand,
} from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IStatementDemand } from "../least-work/IStatementDemand";
import { decisionTies } from "../least-work/decisionTies";
import { requiredStatement } from "../least-work/requiredStatement";
import { statementDemand } from "../least-work/statementDemand";

/**
 * Bind one ordered set of operations before laying paths or solving times.
 * The resolved occurrence owns its address, passes, cuts and symbolic bounds.
 * Its read row describes the candidate changes even for unrestricted playback.
 * Only a selective reader needs a coordinate expansion of those rows.
 *
 * Each decision opens a new leg. Never carry an expansion through a change
 * of active ties, a silenced path or a new statement numbering.
 */
export function planLegOperations(
  staging: IAutoMovieResolvedStaging,
  reads: IAutoMovieResolvedReads,
  leg: AutoMovieKinematicsStepPlaying.ILeg,
  horizon: number,
  point: IAutoMovieStagingDemand.IPoint | null,
  declaredBodies: IAutoMovieResolvedStaging["bodies"] = staging.bodies,
) {
  const paths: number[] = [];
  const events: IAutoMovieResolvedStatement[] = [];
  const lower = new Map<number, IAutoMovieResolvedStaging["durations"][number][]>();
  const required: number[] = [];
  const locks: number[] = [];
  let firstCoupled: number | undefined;
  const operations = staging.statements.map((source, index) => {
    const method = methodOf(source);
    if (method === "lay") paths.push(index);
    if (method === "event") {
      events.push(source);
      if (!lower.has(source.from)) lower.set(source.from, []);
    }
    if (method === "conditional-lock") locks.push(index);
    if (requiredStatement(source)) required.push(index);
    // Only a fixed clock and independent authored paths or bases qualify
    // for omission. An unresolved branch or physical effect keeps its owner.
    if (firstCoupled === undefined && method !== "base" && method !== "clock" &&
        method !== "lay" && method !== "rate") firstCoupled = index;
    return { source, inputs: reads.statements[index]!, method };
  });
  const choices = new Map<number, number>();
  if (events.length || staging.choices.length) {
    for (const duration of staging.durations) {
      const { from, to, least, most } = duration;
      if (least !== -Infinity) lower.get(to)?.push(duration);
      if (least === 0 && most === 0 && !choices.has(to)) choices.set(to, from);
    }
  }
  // The clock and the motion writer consume different ends for a right
  // limit. Keep the exact requested point distinct from the solve bound.
  const solveUntil = point && point.side !== "left" && point.second === horizon && horizon < Infinity
    ? horizon + staging.staging.tolerance.time
    : horizon;
  let expanded: readonly IStatementDemand[] | undefined;
  let changing: ReturnType<typeof decisionTies> | undefined;
  return {
    staging, reads, operations, paths, events, locks, required, choices, solveUntil,
    begin: leg.second, point, horizon, firstCoupled,
    decisionTies(): ReturnType<typeof decisionTies> {
      changing ??= decisionTies(declaredBodies);
      return changing;
    },
    /** Evaluate only bounds that actually constrain an event on this clock. */
    eventStart(moment: number, seconds: ArrayLike<number>): number {
      let start = -Infinity;
      for (const { from, least } of lower.get(moment) ?? [])
        start = Math.max(start, seconds[from]! + least);
      return start;
    },
    expand(): readonly IStatementDemand[] {
      expanded ??= operations.map(({ source, inputs }) =>
        statementDemand(staging, source, inputs));
      return expanded;
    },
  };
}

/** A contact, event or feedback result stays open until its owner resolves it. */
function methodOf({ statement }: IAutoMovieResolvedStatement) {
  switch (statement.type) {
    case "path": return statement.course.type === "rate" ? "rate" : "lay";
    case "instant": return statement.at?.type === "event" ? "event" : "clock";
    case "lock": return statement.while === undefined ? "lock" : "conditional-lock";
    case "condition": return "check";
    case "base": return "base";
    case "keys": return "keys";
    case "meeting": return "contact";
    case "influence":
    case "release": return "response";
    case "cut":
    case "replace":
    case "set":
    case "shape": return "effect";
    case "manner": return "variation";
    case "addition":
    case "coupling":
    case "goal":
    case "relation": return "coupled";
  }
}
