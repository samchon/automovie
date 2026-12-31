import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieStagingAudit,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";
import {
  AutoMovieKinematicsStagingPlaying,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import { finding } from "../diagnostics/finding";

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
        : result.errors.length > 0
          ? result.errors
          : [
              finding(
                "damaged",
                [],
                [],
                staging,
                "A successful staging compilation or at least one error finding explaining failure",
                "The staging compilation reported failure without any error findings.",
                "Inspect the failing compilation producer and ensure it reports at least one finding.",
              ),
            ];
      const openWarnings: readonly IAutoMovieCompilerFinding[] = (
        result.warnings ?? []
      ).filter(({ kind }) => kind === "uncalculated" || kind === "undecided");
      // Count existing `undecided` round findings by structured solver witness so an
      // unrelated `undecided` finding never suppresses unsettled rounds, and duplicate
      // rounds are deduplicated strictly one-for-one without prose scraping.
      const matchedRounds: Map<string, number> = new Map();
      for (const entry of [...errors, ...openWarnings]) {
        const id: string | null = roundKey(entry);
        if (id !== null)
          matchedRounds.set(id, (matchedRounds.get(id) ?? 0) + 1);
      }
      const roundItems: IAutoMovieStagingAudit.IItem[] = [];
      for (const round of report?.rounds ?? []) {
        const entry: IAutoMovieCompilerFinding = roundFinding(round);
        const id: string = roundKey(entry)!;
        const remaining: number = matchedRounds.get(id) ?? 0;
        if (remaining > 0) {
          matchedRounds.set(id, remaining - 1);
          continue;
        }
        roundItems.push({
          staging,
          state: "unverified" as const,
          judged: { type: "finding" as const, entry },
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
          const states: IAutoMovieStagingAudit.State[] = entry.answers.flatMap(
            (answer) => AutoMovieKinematicsStagingPlaying.judge(answer, entry.wish === true) ?? [],
          );
          if (entry.unread.length > 0) states.push("unverified");
          return states.length === 0 ? [] : [{
            staging,
            state: worst(states),
            judged: { type: "statement", entry },
          } as const];
        }),
        ...[
          ...(report?.limits ?? []).map((entry) => ({ type: "limit", entry } as const)),
          ...(report?.pairs ?? []).map((entry) => ({ type: "pair", entry } as const)),
        ].flatMap((judged): readonly IAutoMovieStagingAudit.IItem[] => {
          const state: IAutoMovieStagingAudit.State | null = AutoMovieKinematicsStagingPlaying.judge(judged.entry.answer, false);
          return state === null ? [] : [{ staging, state, judged }];
        }),
      ];
    },
  );
  return {
    type: "staging-audit",
    state: worst(items.map(({ state }) => state)),
    items,
  };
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

/** What the finding of a round is recognized by, or `null` for any other finding. */
function roundKey(
  { kind, termination, witness, value }: IAutoMovieCompilerFinding,
): string | null {
  if (
    kind !== "undecided" ||
    (termination !== "exhausted" && termination !== "stalled") ||
    witness?.interval === undefined ||
    witness.measured === undefined ||
    witness.unit === undefined ||
    typeof value !== "number"
  )
    return null;
  // JSON alone gives an infinite size the text of a missing one.
  return JSON.stringify([
    termination,
    witness.task,
    String(witness.interval.start),
    String(witness.interval.end),
    String(value),
    String(witness.measured),
    witness.unit,
  ]);
}

/** The finding by which the compilation tells of a round, at the rounds of the report. */
function roundFinding(
  round: IAutoMovieStagingReportRound,
): IAutoMovieCompilerFinding {
  const told: AutoMovieKinematicsStepPlaying.IFinding =
    AutoMovieKinematicsStagingPlaying.tellRounds(round, ["rounds"]);
  return {
    ...finding(told.kind, told.segments, [], told.value, told.expected, told.reason, told.fix),
    severity: told.severity,
    termination: told.termination,
    witness: told.witness,
  };
}
