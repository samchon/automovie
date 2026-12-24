import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingAudit,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

/**
 * Judge everything that some stagings declare by what their compilations tell.
 *
 * Nothing is measured here. The compiler has read the finished motion already, so contacts,
 * holds, supports, distances and limits of every body come from its report. A place, a turn or
 * a rate that jumps where nothing is stated is an error of the compilation, because its writer
 * compares both sides of every piece of every body.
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
      return [
        ...errors.map((entry) => ({
          staging,
          state: OPEN.has(entry.kind) ? "unverified" : "failed",
          judged: { type: "finding", entry },
        } as const)),
        // What nobody calculated is not played, also where the compiler only warns of it.
        ...(result.warnings ?? [])
          .filter(({ kind }) => kind === "uncalculated")
          .map((entry) => ({
            staging,
            state: "unverified",
            judged: { type: "finding", entry },
          } as const)),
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
