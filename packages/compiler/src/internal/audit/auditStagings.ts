import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingAudit,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

import { finding } from "../diagnostics/finding";
import { roundIdentity } from "../diagnostics/roundIdentity";

/**
 * Judge everything that some stagings declare by what their compilations tell.
 *
 * Nothing is measured here. The compiler has read the finished motion already, so contacts,
 * holds, supports, distances, limits and unsettled meeting rounds of every body come from
 * its report. A place, a turn or a rate that jumps where nothing is stated is an error of
 * the compilation, because its writer compares both sides of every piece of every body.
 * An empty list has no failed or unverified items and returns `passed` with `items: []`.
 */
export function auditStagings(
  compiled: readonly IAutoMovieResult<
    IAutoMovieStagingCompilation,
    IAutoMovieCompilerFinding,
    IAutoMovieStagingCompilation | null
  >[],
): IAutoMovieStagingAudit {
  const items: readonly IAutoMovieStagingAudit.IItem[] = compiled.flatMap(
    (result): readonly IAutoMovieStagingAudit.IItem[] => {
      const report = result.value?.report;
      const staging: string | null = report?.staging ?? null;
      const errors: readonly IAutoMovieCompilerFinding[] = result.success
        ? []
        : result.errors;
      const openWarnings: readonly IAutoMovieCompilerFinding[] = (
        result.warnings ?? []
      ).filter(({ kind }) => kind === "uncalculated" || kind === "undecided");
      // Count existing `undecided` round findings by stable round identifier so an
      // unrelated `undecided` finding never suppresses exhausted rounds, and duplicate
      // rounds are deduplicated strictly one-for-one.
      const matchedRounds: Map<string, number> = new Map();
      for (const entry of [...errors, ...openWarnings]) {
        if (entry.kind !== "undecided") continue;
        const id: string | null = extractRoundIdentity(entry.reason);
        if (id !== null)
          matchedRounds.set(id, (matchedRounds.get(id) ?? 0) + 1);
      }
      const roundItems: IAutoMovieStagingAudit.IItem[] = [];
      for (const round of report?.rounds ?? []) {
        const id: string = roundIdentity(round);
        const remaining: number = matchedRounds.get(id) ?? 0;
        if (remaining > 0) {
          matchedRounds.set(id, remaining - 1);
          continue;
        }
        roundItems.push({
          staging,
          state: "unverified" as const,
          judged: { type: "finding" as const, entry: roundFinding(round) },
        });
      }
      return [
        ...errors.map((entry) => ({
          staging,
          state: OPEN.has(entry.kind) ? "unverified" : "failed",
          judged: { type: "finding", entry },
        } as const)),
        // What nobody calculated or settled is not verified, also where the compiler only warns of it.
        ...openWarnings.map((entry) => ({
          staging,
          state: "unverified",
          judged: { type: "finding", entry },
        } as const)),
        ...roundItems,
        ...(report?.statements ?? []).flatMap((entry) => {
          const states: IAutoMovieStagingAudit.State[] = entry.wish
            ? []
            : entry.answers.map(stateOf);
          if (entry.unread.length > 0) states.push("unverified");
          return states.length === 0 ? [] : [{
            staging,
            state: worst(states),
            judged: { type: "statement", entry },
          } as const];
        }),
        ...(report?.limits ?? []).map((entry) => ({
          staging,
          state: stateOf(entry.answer),
          judged: { type: "limit", entry },
        } as const)),
        ...(report?.pairs ?? []).map((entry) => ({
          staging,
          state: stateOf(entry.answer),
          judged: { type: "pair", entry },
        } as const)),
      ];
    },
  );
  return {
    type: "staging-audit",
    state: worst(items.map(({ state }) => state)),
    items,
  };
}

function stateOf(
  { outcome }: IAutoMovieStagingAnswer,
): IAutoMovieStagingAudit.State {
  switch (outcome.type) {
    case "met":
      return "passed";
    case "impossible":
    case "nearest":
      return "failed";
    case "undecided":
    case "untested":
      return "unverified";
    default:
      return "unverified";
  }
}

function worst(
  states: readonly IAutoMovieStagingAudit.State[],
): IAutoMovieStagingAudit.State {
  if (states.includes("failed")) return "failed";
  return states.includes("unverified") ? "unverified" : "passed";
}

/** Kinds of errors that leave open whether the declaration holds. */
const OPEN: ReadonlySet<string> = new Set([
  "uncalculated",
  "undecided",
  "missing",
  "budget",
  "stale",
  "storage",
]);

function extractRoundIdentity(reason: string): string | null {
  const match: RegExpMatchArray | null = /\[(round:[^\]]+)\]/u.exec(reason);
  return match ? match[1]! : null;
}

function roundFinding(
  round: IAutoMovieStagingReportRound,
): IAutoMovieCompilerFinding<"undecided"> {
  const bodies: string = round.bodies.join(", ");
  return {
    ...finding(
      "undecided",
      ["rounds"],
      [],
      round.rounds,
      "All meeting rounds settled within the round limit",
      `The ${round.work} rounds for ${bodies} stopped after ${round.rounds} rounds between ${round.interval.start} s and ${round.interval.end} s with ${round.remains.value} ${round.remains.unit} remaining [${roundIdentity(round)}].`,
      "Give the meeting bodies more room or time so contact rounds settle.",
    ),
    severity: "warning",
  };
}
