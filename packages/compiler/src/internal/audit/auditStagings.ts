import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieSolverWitness,
  IAutoMovieStagingAudit,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

import { describeRound } from "../diagnostics/describeRound";
import { finding } from "../diagnostics/finding";
import { judgeAnswer } from "../diagnostics/judgeAnswer";
import { roundWitness } from "../diagnostics/roundWitness";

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
      // Count existing `undecided` round findings by structured solver witness so an
      // unrelated `undecided` finding never suppresses exhausted rounds, and duplicate
      // rounds are deduplicated strictly one-for-one without prose scraping.
      const matchedRounds: Map<string, number> = new Map();
      for (const entry of [...errors, ...openWarnings]) {
        const id: string | null = findingRoundKey(entry);
        if (id !== null)
          matchedRounds.set(id, (matchedRounds.get(id) ?? 0) + 1);
      }
      const roundItems: IAutoMovieStagingAudit.IItem[] = [];
      for (const round of report?.rounds ?? []) {
        const id: string = reportRoundKey(round);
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
          const states: IAutoMovieStagingAudit.State[] = entry.answers.flatMap(
            (answer) => judgeAnswer(answer, entry.wish === true) ?? [],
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
          const state: IAutoMovieStagingAudit.State | null = judgeAnswer(judged.entry.answer, false);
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

function findingRoundKey(entry: IAutoMovieCompilerFinding): string | null {
  if (
    entry.kind !== "undecided" ||
    entry.termination !== "exhausted" ||
    entry.witness === undefined ||
    entry.witness.interval === undefined ||
    entry.witness.measured === undefined ||
    entry.witness.unit === undefined ||
    typeof entry.value !== "number"
  )
    return null;
  return roundKey(
    entry.witness.task,
    entry.witness.interval.start,
    entry.witness.interval.end,
    entry.value,
    entry.witness.measured,
    entry.witness.unit,
  );
}

function reportRoundKey(round: IAutoMovieStagingReportRound): string {
  const witness: IAutoMovieSolverWitness = roundWitness(round);
  return roundKey(
    witness.task,
    round.interval.start,
    round.interval.end,
    round.rounds,
    round.remains.value,
    round.remains.unit,
  );
}

function roundKey(
  task: string,
  start: number,
  end: number,
  rounds: number,
  measured: number,
  unit: string,
): string {
  return JSON.stringify([
    task,
    String(start),
    String(end),
    String(rounds),
    String(measured),
    unit,
  ]);
}

function roundFinding(
  round: IAutoMovieStagingReportRound,
): IAutoMovieCompilerFinding<"undecided"> {
  return {
    ...finding(
      "undecided",
      ["rounds"],
      [],
      round.rounds,
      `All ${round.work} rounds settled within the round limit`,
      describeRound(round),
      round.work === "meeting"
        ? "Give the meeting bodies more room or time so contact rounds settle."
        : "Check the selected movement and its answers before changing the constraints.",
    ),
    severity: "warning",
    termination: "exhausted",
    witness: roundWitness(round),
  };
}
